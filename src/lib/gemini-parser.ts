import { sanitizeDeckPayload } from "./payload-sanitizer";
import {
  SINGLE_PASS_CHAR_LIMIT,
  compactTranscript,
  splitTranscriptChunks,
} from "./transcript-utils";
import type { AnalysisMeta, DeckPayload, InputMode, SessionMode } from "./types";

export interface GeminiGenerationResult {
  payload: DeckPayload | null;
  meta: AnalysisMeta;
}

const DEFAULT_PRIMARY_MODEL = "gemini-2.5-flash";
const DEFAULT_BACKUP_MODEL = "gemini-2.5-flash-lite";
const REQUEST_TIMEOUT_MS = 30_000;
const MAX_CHUNKS = 4;

function buildModelChain(): string[] {
  const configured = process.env.GEMINI_MODEL?.trim();
  const candidates = [configured || DEFAULT_PRIMARY_MODEL, DEFAULT_PRIMARY_MODEL, DEFAULT_BACKUP_MODEL];
  return Array.from(new Set(candidates.filter(Boolean)));
}

function getSuggestedFallbackMode(requestedMode: InputMode): SessionMode {
  return requestedMode === "auto" ? "general" : requestedMode;
}

function buildDeckPrompt(transcriptText: string, requestedMode: InputMode): string {
  const modeInstruction =
    requestedMode === "auto"
      ? `Auto-detect the best mode: "investing" (stock market, SOIC/TechnoFunda, earnings, trading setups), "ai_workshop" (Outskill, AI tools, prompts, workflows, vibe coding), or "general" (team sync, client call, planning, ops).`
      : `Use mode "${requestedMode}".`;

  return `You are Meetings Action Deck, an expert executive strategist that converts raw meeting transcripts or AI summaries (from Zoom, Wispr Flow, Google Meet, Teams, Fathom, Otter, or brief inline notes) into accurate, grounded 7-slide Action Decks.

${modeInstruction}

Critical Grounding & Accuracy Rules:
- Extract EVERY explicit fact: meeting date, exact title/code/IDs (e.g. "OUTSKILL-JUDGE-ORBIT-01"), participants/owners, decisions, action items with exact due dates & priorities, risks, blockers, and open questions.
- NEVER invent fake decisions, tasks, stock prices, deadlines, or owners that are not in the input. If a section genuinely has nothing in the input, return an EMPTY array [] for that section.
- Respect explicit non-tasks / distractors: if the input says something was "discussed but assigned no task", "no action needed", or "no owner", do NOT turn it into an action_item.
- If a single sentence lists multiple labeled clauses (e.g. "Decision: ... Action: ... Risk: ... Open question: ..."), extract EACH clause into the proper slide field.
- Preserve exact dates written in the input (e.g. "10 August 2026", "14 August 2026"). Do NOT replace missing dates with today's date; use "Not specified" if absent.
- Distill verbose transcripts into punchy, scannable slide bullets (max 22 words each) without dropping key names, tickers, numbers, or deadlines.
- Mode-specific slide headers:
  • "investing": spotlight_title = "Stocks & Frameworks Spotlight", checklist_title = "Pre-Market & Research Checklist". Stances: Bullish, Watch, Hold, Avoid, Framework.
  • "ai_workshop": spotlight_title = "Tools, Frameworks & Prompts", checklist_title = "Build & Apply Checklist". Stances: Try Now, Framework, Prompt, Core Skill.
  • "general": spotlight_title = "Key Topics Spotlight", checklist_title = "Follow-Up Checklist". Stances: Confirmed, Active, Watch, Deferred.

Return STRICT JSON matching this exact structure (no markdown fences, no commentary):
{
  "title": "short crisp session title preserving key identifiers",
  "mode": "investing" | "ai_workshop" | "general",
  "meeting_date": "exact date from input or 'Not specified'",
  "attendees": "comma-separated names/groups from input or 'Session Participants'",
  "bias_or_tone": "2-3 word badge",
  "tldr": "1-2 sharp sentences summarizing what actually happened",
  "key_metrics": [{ "label": "short label", "value": "short value" }],
  "highlights": [{ "theme": "theme heading", "bullets": ["punchy bullet"] }],
  "spotlight_title": "string",
  "spotlight_items": [{ "name_or_ticker": "string", "category": "string", "stance": "string", "note_or_catalyst": "string", "level_or_tip": "string" }],
  "decisions": { "confirmed": ["confirmed decision"], "evaluating": ["still under review"] },
  "action_items": [{ "text": "clear task description", "tag_or_ticker": "short tag", "owner": "exact person or 'Unassigned'", "due_date": "exact date or 'Not specified'", "priority": "high" | "medium" | "low" }],
  "risks_and_questions": [{ "item": "string", "type": "risk" | "blocker" | "open_question" }],
  "checklist_title": "string",
  "checklist": [{ "label": "actionable step", "timing": "timing or due date" }]
}

RAW MEETING TRANSCRIPT / SUMMARY:
"""
${transcriptText}
"""`;
}

function buildChunkDigestPrompt(chunk: string, chunkIdx: number, totalChunks: number): string {
  return `You are extracting a faithful structured digest from segment ${chunkIdx + 1} of ${totalChunks} of a long meeting transcript.
Preserve EVERY specific fact, meeting date, ID/code, speaker/owner name, stock ticker/tool/framework, decision, action item (with owner, exact due date, priority), risk, blocker, and open question. Do NOT invent tasks or turn non-tasks into actions.
Return concise plain-text notes grouped under: Title/Date/Participants, Key Themes, Stocks/Tools/Topics, Decisions, Action Items, Risks & Open Questions.

SEGMENT ${chunkIdx + 1}/${totalChunks}:
"""
${chunk}
"""`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface CallGeminiOutcome {
  text: string | null;
  error?: string;
  retryable: boolean;
  thinkingRejected?: boolean;
}

async function callGeminiEndpoint(
  apiKey: string,
  model: string,
  prompt: string,
  jsonMode: boolean,
  includeThinkingZero: boolean
): Promise<CallGeminiOutcome> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.15,
  };
  if (jsonMode) {
    generationConfig.responseMimeType = "application/json";
  }
  if (includeThinkingZero && model.includes("2.5")) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      const snippet = errText.replace(/\s+/g, " ").slice(0, 220);
      const thinkingRejected =
        response.status === 400 && /thinking|unknown name/i.test(snippet);
      const retryable =
        response.status === 429 ||
        response.status >= 500 ||
        response.status === 408;

      return {
        text: null,
        error: `${model} HTTP ${response.status}: ${snippet || response.statusText}`,
        retryable,
        thinkingRejected,
      };
    }

    const data = await response.json();
    const candidate = data?.candidates?.[0];
    const finishReason = candidate?.finishReason;
    const text: string | undefined = candidate?.content?.parts?.[0]?.text;

    if (!text) {
      return {
        text: null,
        error: `${model} empty response (finishReason=${finishReason || "unknown"})`,
        retryable: finishReason === "OTHER" || !finishReason,
      };
    }

    if (finishReason === "MAX_TOKENS") {
      return {
        text: null,
        error: `${model} truncated output (MAX_TOKENS)`,
        retryable: true,
      };
    }

    return { text, retryable: false };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      text: null,
      error: `${model} request error: ${msg.slice(0, 180)}`,
      retryable: true,
    };
  }
}

async function callGeminiWithRetry(
  apiKey: string,
  models: string[],
  prompt: string,
  jsonMode: boolean
): Promise<{ text: string | null; modelUsed?: string; lastError?: string }> {
  let lastError: string | undefined;

  for (const model of models) {
    let useThinkingZero = model.includes("2.5");

    for (let attempt = 0; attempt < 2; attempt++) {
      const res = await callGeminiEndpoint(apiKey, model, prompt, jsonMode, useThinkingZero);

      if (res.text) {
        return { text: res.text, modelUsed: model };
      }

      lastError = res.error;
      console.warn(
        JSON.stringify({
          event: "gemini_call_failed",
          model,
          attempt: attempt + 1,
          jsonMode,
          error: res.error,
        })
      );

      // If a model rejects thinkingConfig, retry immediately without it.
      if (res.thinkingRejected && useThinkingZero) {
        useThinkingZero = false;
        continue;
      }

      if (!res.retryable) break;
      if (attempt === 0) await sleep(650);
    }
  }

  return { text: null, lastError };
}

function parseJsonLoose(rawText: string): unknown {
  const cleaned = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Could not extract valid JSON object from AI output");
  }
}

export async function generateDeckWithGemini(
  rawText: string,
  requestedMode: InputMode
): Promise<GeminiGenerationResult> {
  const inputChars = rawText.length;
  const compacted = compactTranscript(rawText);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey || apiKey === "your-gemini-api-key") {
    return {
      payload: null,
      meta: {
        input_chars: inputChars,
        analyzed_chars: compacted.length,
        truncated: false,
        chunked: false,
        ai_error: "GEMINI_API_KEY is not configured",
      },
    };
  }

  const models = buildModelChain();
  let effectiveText = compacted;
  let analyzedChars = compacted.length;
  let truncated = false;
  let chunked = false;

  // Map-reduce path for ultra-long transcripts (> 350k chars)
  if (compacted.length > SINGLE_PASS_CHAR_LIMIT) {
    chunked = true;
    const allChunks = splitTranscriptChunks(compacted);
    const chunks = allChunks.slice(0, MAX_CHUNKS);
    if (allChunks.length > MAX_CHUNKS) {
      truncated = true;
      analyzedChars = chunks.reduce((sum, c) => sum + c.length, 0);
    }

    const digests: string[] = [];
    for (let i = 0; i < chunks.length; i++) {
      const digestRes = await callGeminiWithRetry(
        apiKey,
        models,
        buildChunkDigestPrompt(chunks[i], i, chunks.length),
        false
      );
      if (digestRes.text) {
        digests.push(`=== SEGMENT ${i + 1} ===\n${digestRes.text}`);
      }
    }

    if (digests.length > 0) {
      effectiveText = digests.join("\n\n");
    } else {
      // Fallback to head + tail sampling if digesting failed
      const half = Math.floor(SINGLE_PASS_CHAR_LIMIT / 2);
      effectiveText = `${compacted.slice(0, half)}\n\n[...middle omitted...]\n\n${compacted.slice(-half)}`;
      analyzedChars = SINGLE_PASS_CHAR_LIMIT;
      truncated = true;
    }
  }

  const prompt = buildDeckPrompt(effectiveText, requestedMode);
  const res = await callGeminiWithRetry(apiKey, models, prompt, true);

  if (!res.text) {
    console.error(
      JSON.stringify({
        event: "gemini_deck_generation_fallback",
        inputChars,
        analyzedChars,
        chunked,
        truncated,
        error: res.lastError,
      })
    );
    return {
      payload: null,
      meta: {
        input_chars: inputChars,
        analyzed_chars: analyzedChars,
        truncated,
        chunked,
        ai_error: res.lastError || "All Gemini attempts failed",
      },
    };
  }

  try {
    const parsed = parseJsonLoose(res.text);
    const sanitized = sanitizeDeckPayload(parsed, getSuggestedFallbackMode(requestedMode));
    if (!sanitized.payload) {
      console.error(
        JSON.stringify({
          event: "gemini_schema_validation_failed",
          model: res.modelUsed,
          error: sanitized.error,
        })
      );
      return {
        payload: null,
        meta: {
          input_chars: inputChars,
          analyzed_chars: analyzedChars,
          truncated,
          chunked,
          model_used: res.modelUsed,
          ai_error: `Schema validation failed: ${sanitized.error}`,
        },
      };
    }

    return {
      payload: {
        ...sanitized.payload,
        analysis_meta: {
          input_chars: inputChars,
          analyzed_chars: analyzedChars,
          truncated,
          chunked,
          model_used: res.modelUsed,
        },
      },
      meta: {
        input_chars: inputChars,
        analyzed_chars: analyzedChars,
        truncated,
        chunked,
        model_used: res.modelUsed,
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(
      JSON.stringify({
        event: "gemini_json_parse_failed",
        model: res.modelUsed,
        error: msg,
      })
    );
    return {
      payload: null,
      meta: {
        input_chars: inputChars,
        analyzed_chars: analyzedChars,
        truncated,
        chunked,
        model_used: res.modelUsed,
        ai_error: `JSON parse failed: ${msg}`,
      },
    };
  }
}
