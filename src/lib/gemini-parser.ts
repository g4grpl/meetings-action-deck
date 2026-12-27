import { DeckPayloadSchema, type DeckPayload, type InputMode } from "./types";

export async function generateDeckWithGemini(
  rawText: string,
  requestedMode: InputMode
): Promise<DeckPayload | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key") {
    return null;
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const modeInstruction =
    requestedMode === "auto"
      ? `Auto-detect the best mode: "investing" (stock market, SOIC/TechnoFunda, earnings, trading setups), "ai_workshop" (Outskill, AI tools, prompts, workflows, vibe coding), or "general" (team sync, client call, ops).`
      : `Use mode "${requestedMode}".`;

  const prompt = `You are Meetings Action Deck, an expert presentation strategist that turns raw meeting transcripts or AI summaries (from Zoom, Wispr Flow, Google Meet, Teams, Fathom, Otter, etc.) into crisp, executive-ready 7-slide Action Decks.

${modeInstruction}

Rules:
- Distill dense paragraphs into punchy, scannable slide-ready bullets (max 20 words each).
- Never invent facts, stock prices, or owners that contradict the input; if owner is unclear, use "Me" or "Team".
- For "investing" mode: set spotlight_title to "Stocks & Frameworks Spotlight" and checklist_title to "Pre-Market & Research Checklist". Use stances like Bullish, Watch, Hold, Avoid, or Framework.
- For "ai_workshop" mode: set spotlight_title to "Tools, Frameworks & Prompts" and checklist_title to "Build & Apply Checklist". Use stances like Try Now, Framework, Prompt, or Core Skill.
- For "general" mode: set spotlight_title to "Key Topics Spotlight" and checklist_title to "Follow-Up Checklist".
- Return STRICT JSON matching this exact shape (no markdown fences, no extra text):
{
  "title": "short crisp session title",
  "mode": "investing" | "ai_workshop" | "general",
  "meeting_date": "string",
  "attendees": "comma-separated names or group",
  "bias_or_tone": "2-3 word badge",
  "tldr": "2 sharp sentences max",
  "key_metrics": [{ "label": "string", "value": "string" }],
  "highlights": [{ "theme": "string", "bullets": ["string"] }],
  "spotlight_title": "string",
  "spotlight_items": [{ "name_or_ticker": "string", "category": "string", "stance": "string", "note_or_catalyst": "string", "level_or_tip": "string" }],
  "decisions": { "confirmed": ["string"], "evaluating": ["string"] },
  "action_items": [{ "text": "string", "tag_or_ticker": "string", "owner": "string", "due_date": "string", "priority": "high" | "medium" | "low" }],
  "risks_and_questions": [{ "item": "string", "type": "risk" | "blocker" | "open_question" }],
  "checklist_title": "string",
  "checklist": [{ "label": "string", "timing": "string" }]
}

RAW MEETING TRANSCRIPT / SUMMARY:
"""
${rawText.slice(0, 18000)}
"""`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: "application/json",
        },
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) return null;

    const data = await response.json();
    const text: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) return null;

    const jsonText = text.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    const parsed = JSON.parse(jsonText);
    const validated = DeckPayloadSchema.safeParse(parsed);
    return validated.success ? validated.data : null;
  } catch {
    return null;
  }
}
