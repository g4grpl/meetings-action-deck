import {
  type DeckPayload,
  type InputMode,
  type Priority,
  type SessionMode,
  MODE_META,
} from "./types";

export function detectSessionMode(rawText: string, requested: InputMode): SessionMode {
  if (requested !== "auto") return requested;
  const lower = rawText.toLowerCase();

  const investingScore = [
    "stock",
    "ticker",
    "earnings",
    "pat ",
    "ebitda",
    "margin",
    "valuation",
    "nifty",
    "dma",
    "ema",
    "breakout",
    "pivot",
    "portfolio",
    "soic",
    "technofunda",
    "concall",
    "order book",
    "bullish",
    "bearish",
    "stop loss",
    "stop-loss",
    "sector",
    "market",
  ].reduce((acc, kw) => acc + (lower.includes(kw) ? 1 : 0), 0);

  const aiScore = [
    "outskill",
    "prompt",
    "llm",
    "agent",
    "workflow",
    "automation",
    "vibe coding",
    "gemini",
    "claude",
    "chatgpt",
    "supabase",
    "vercel",
    "netlify",
    "api",
    "json",
    "lovable",
    "bolt",
    "hackathon",
    "workshop",
    "loom",
    "prototype",
    "ai tool",
  ].reduce((acc, kw) => acc + (lower.includes(kw) ? 1 : 0), 0);

  if (investingScore >= 3 && investingScore >= aiScore) return "investing";
  if (aiScore >= 3) return "ai_workshop";
  return "general";
}

function cleanBullet(line: string): string {
  return line
    .replace(/^\s*[-*•●▪◦]\s+/, "")
    .replace(/^\s*\d+[.)]\s+/, "")
    .replace(/\*\*/g, "")
    .trim();
}

function splitSections(rawText: string): Record<string, string[]> {
  const lines = rawText.split(/\r?\n/);
  const sections: Record<string, string[]> = { _intro: [] };
  let current = "_intro";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const lower = line.toLowerCase().replace(/[:*#]+$/g, "").trim();
    if (
      /^(quick recap|recap|summary|overview|tl;?dr)$/i.test(lower)
    ) {
      current = "recap";
      sections[current] ??= [];
      continue;
    }
    if (
      /(key themes|key takeaways|discussion|highlights|topics discussed|main points)/i.test(lower) &&
      line.length < 70
    ) {
      current = "highlights";
      sections[current] ??= [];
      continue;
    }
    if (
      /(stocks|frameworks|tools|spotlight|covered|assets|watchlist|key topics)/i.test(lower) &&
      line.length < 70 &&
      !line.startsWith("-") &&
      !line.startsWith("•")
    ) {
      current = "spotlight";
      sections[current] ??= [];
      continue;
    }
    if (/(decisions|agreed|conclusions)/i.test(lower) && line.length < 60) {
      current = "decisions";
      sections[current] ??= [];
      continue;
    }
    if (/(action items|tasks|to-do|todo|assignments|owners)/i.test(lower) && line.length < 60) {
      current = "actions";
      sections[current] ??= [];
      continue;
    }
    if (/(risks|blockers|red flags|open questions|concerns|watchouts)/i.test(lower) && line.length < 70) {
      current = "risks";
      sections[current] ??= [];
      continue;
    }
    if (/(next steps|follow[- ]?up|checklist|before market|agenda)/i.test(lower) && line.length < 60) {
      current = "next";
      sections[current] ??= [];
      continue;
    }

    sections[current] ??= [];
    sections[current].push(line);
  }

  return sections;
}

function extractHeaderField(lines: string[], regex: RegExp): string {
  for (const line of lines) {
    const match = line.match(regex);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function parsePriority(text: string): Priority {
  const lower = text.toLowerCase();
  if (lower.includes("[high]") || /\b(urgent|asap|critical|high priority|before market)\b/.test(lower)) {
    return "high";
  }
  if (lower.includes("[low]") || /\b(low priority|later|nice to have|optional)\b/.test(lower)) {
    return "low";
  }
  return "medium";
}

function parseBracketTags(text: string): { cleaned: string; tag: string } {
  const matches = [...text.matchAll(/\[([^\]]+)\]/g)];
  let tag = "";
  for (const m of matches) {
    const val = m[1].trim();
    if (!/^(high|medium|low)$/i.test(val) && !tag) {
      tag = val;
    }
  }
  const cleaned = text.replace(/\s*\[[^\]]+\]/g, "").trim();
  return { cleaned, tag };
}

function parseDueDate(text: string): string {
  const match = text.match(
    /\bby\s+((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|\s+(?:morning|noon|afternoon|evening|night|before market open))?|today|tomorrow|this week|next week|end of week|eod|eow)\b/i
  );
  if (match?.[1]) {
    return match[1].trim().replace(/\s+/g, " ");
  }
  return "This week";
}

function extractTitle(intro: string[], mode: SessionMode): string {
  const explicit = extractHeaderField(
    intro,
    /^(?:meeting summary|meeting|title|session|subject)\s*:\s*(.+)$/i
  );
  if (explicit) return explicit;
  const firstMeaningful = intro.find(
    (l) => !/^(date|participants|attendees|host)\s*:/i.test(l) && l.length > 4
  );
  if (firstMeaningful) {
    return firstMeaningful.replace(/^#+\s*/, "").slice(0, 80);
  }
  return `${MODE_META[mode].label} — Action Deck`;
}

export function buildFallbackDeck(rawText: string, requestedMode: InputMode): DeckPayload {
  const mode = detectSessionMode(rawText, requestedMode);
  const sections = splitSections(rawText);
  const intro = sections._intro ?? [];
  const allBullets = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•●]\s+/.test(l) || /^\d+[.)]\s+/.test(l))
    .map(cleanBullet);

  const title = extractTitle(intro, mode);
  const meeting_date =
    extractHeaderField(intro, /^date\s*:\s*(.+)$/i) ||
    new Date().toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  const attendees =
    extractHeaderField(intro, /^(?:participants|attendees|present)\s*:\s*(.+)$/i) ||
    "Session Participants";

  const recapLines = (sections.recap ?? []).map(cleanBullet);
  const tldr =
    recapLines.join(" ").slice(0, 260) ||
    rawText.replace(/\s+/g, " ").trim().slice(0, 220) +
      (rawText.length > 220 ? "…" : "");

  // Bias / tone
  let bias_or_tone = "Action-Focused";
  const lower = rawText.toLowerCase();
  if (mode === "investing") {
    if (lower.includes("bullish") && !lower.includes("bearish")) bias_or_tone = "Constructive / Selective";
    else if (lower.includes("bearish") && !lower.includes("bullish")) bias_or_tone = "Cautious / Defensive";
    else bias_or_tone = "Tactical / Risk-Managed";
  } else if (mode === "ai_workshop") {
    bias_or_tone = "Hands-On / Ship-First";
  }

  // Highlights
  const rawHighlights = (sections.highlights ?? []).map(cleanBullet);
  const highlightSource = rawHighlights.length > 0 ? rawHighlights : allBullets.slice(0, 4);
  const highlights =
    highlightSource.length > 0
      ? highlightSource.slice(0, 4).map((line, i) => {
          const colonIdx = line.indexOf(":");
          if (colonIdx > 3 && colonIdx < 48) {
            return {
              theme: line.slice(0, colonIdx).trim(),
              bullets: [line.slice(colonIdx + 1).trim()],
            };
          }
          return {
            theme: `Key Takeaway ${i + 1}`,
            bullets: [line],
          };
        })
      : [
          {
            theme: "Session Overview",
            bullets: [tldr],
          },
        ];

  // Spotlight items
  const rawSpotlight = (sections.spotlight ?? []).map(cleanBullet);
  const spotlight_items =
    rawSpotlight.length > 0
      ? rawSpotlight.slice(0, 6).map((line) => {
          const parts = line.split("|").map((p) => p.trim());
          if (parts.length >= 3) {
            return {
              name_or_ticker: parts[0],
              category:
                mode === "investing"
                  ? /framework|ema|dma|pattern|sizing/i.test(parts[1] + parts[0])
                    ? "Framework"
                    : "Stock"
                  : mode === "ai_workshop"
                    ? /prompt/i.test(parts[0] + parts[1])
                      ? "Prompt"
                      : /framework|capture/i.test(parts[0] + parts[1])
                        ? "Framework"
                        : "AI Tool"
                    : "Topic",
              stance: parts[1],
              note_or_catalyst: parts[2],
              level_or_tip: parts[3] || (mode === "investing" ? "Monitor volume & invalidation" : "Apply in next build"),
            };
          }
          const colonIdx = line.indexOf(":");
          return {
            name_or_ticker: colonIdx > 1 && colonIdx < 36 ? line.slice(0, colonIdx).trim() : line.slice(0, 28),
            category: mode === "investing" ? "Focus" : mode === "ai_workshop" ? "AI Tool" : "Topic",
            stance: mode === "investing" ? "Watch" : mode === "ai_workshop" ? "Try Now" : "Medium",
            note_or_catalyst: colonIdx > 1 && colonIdx < 36 ? line.slice(colonIdx + 1).trim() : line,
            level_or_tip: mode === "investing" ? "Review before entry" : "Test this week",
          };
        })
      : highlights.slice(0, 3).map((h) => ({
          name_or_ticker: h.theme,
          category: mode === "investing" ? "Theme" : mode === "ai_workshop" ? "Framework" : "Topic",
          stance: mode === "investing" ? "Watch" : mode === "ai_workshop" ? "Try Now" : "Active",
          note_or_catalyst: h.bullets[0] || tldr,
          level_or_tip: "Follow up during review",
        }));

  // Decisions
  const confirmed: string[] = [];
  const evaluating: string[] = [];
  for (const line of (sections.decisions ?? []).map(cleanBullet)) {
    if (/^(under review|evaluating|pending|tbd|maybe)/i.test(line)) {
      evaluating.push(line.replace(/^(under review|evaluating|pending|tbd)\s*:\s*/i, "").trim());
    } else {
      confirmed.push(line.replace(/^confirmed\s*:\s*/i, "").trim());
    }
  }
  if (confirmed.length === 0 && evaluating.length === 0) {
    confirmed.push("Convert session takeaways into tracked action items before the next check-in.");
    evaluating.push("Confirm owners and exact deadlines for open discussion points.");
  }

  // Action Items
  const rawActions = (sections.actions ?? []).map(cleanBullet);
  const actionCandidates =
    rawActions.length > 0
      ? rawActions
      : allBullets.filter((b) => /\b(will|need to|should|review|read|send|build|test|run|share|update|create|check|submit)\b/i.test(b));

  const action_items = (actionCandidates.length > 0 ? actionCandidates : ["Review session summary and assign next steps."])
    .slice(0, 10)
    .map((line) => {
      const priority = parsePriority(line);
      const { cleaned, tag } = parseBracketTags(line);
      const due_date = parseDueDate(cleaned);
      const ownerMatch = cleaned.match(/^([A-Z][a-zA-Z]{1,18})\s*:\s*(.+)$/);
      const owner = ownerMatch ? ownerMatch[1].trim() : "Me";
      const text = ownerMatch ? ownerMatch[2].trim() : cleaned;
      return {
        text,
        tag_or_ticker: tag || (mode === "investing" ? "Research" : mode === "ai_workshop" ? "Build" : "Action"),
        owner,
        due_date,
        priority,
      };
    });

  // Risks & Open Questions
  const rawRisks = (sections.risks ?? []).map(cleanBullet);
  const risks_and_questions = (
    rawRisks.length > 0
      ? rawRisks
      : ["Confirm unverified assumptions and key deadlines before acting on session items."]
  )
    .slice(0, 6)
    .map((line) => {
      if (/^open question/i.test(line) || line.endsWith("?")) {
        return {
          item: line.replace(/^open question\s*:\s*/i, "").trim(),
          type: "open_question" as const,
        };
      }
      if (/^blocker/i.test(line)) {
        return {
          item: line.replace(/^blocker\s*:\s*/i, "").trim(),
          type: "blocker" as const,
        };
      }
      return {
        item: line.replace(/^risk\s*:\s*/i, "").trim(),
        type: "risk" as const,
      };
    });

  // Checklist
  const rawNext = (sections.next ?? []).map(cleanBullet);
  const checklist =
    rawNext.length > 0
      ? rawNext.slice(0, 6).map((label, idx) => ({
          label,
          timing: idx === 0 ? "Next" : "Follow-up",
        }))
      : action_items.slice(0, 4).map((a) => ({
          label: `${a.owner}: ${a.text}`,
          timing: a.due_date,
        }));

  return {
    title,
    mode,
    meeting_date,
    attendees,
    bias_or_tone,
    tldr,
    key_metrics: [
      { label: "Highlights", value: String(highlights.length) },
      { label: mode === "investing" ? "Tracked Ideas" : mode === "ai_workshop" ? "Tools & Prompts" : "Key Topics", value: String(spotlight_items.length) },
      { label: "Decisions", value: String(confirmed.length) },
      { label: "Action Items", value: String(action_items.length) },
    ],
    highlights,
    spotlight_title: MODE_META[mode].spotlightLabel,
    spotlight_items,
    decisions: { confirmed, evaluating },
    action_items,
    risks_and_questions,
    checklist_title: MODE_META[mode].checklistLabel,
    checklist,
  };
}
