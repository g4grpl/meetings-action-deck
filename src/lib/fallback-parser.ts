import {
  type AnalysisMeta,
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
    "dividend",
    "downgrade",
    "upgrade cycle",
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
    "api key",
    "json",
    "lovable",
    "bolt",
    "hackathon",
    "loom",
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
    .replace(/\[Citation\]/gi, "")
    .trim();
}

function isNonTaskClause(text: string): boolean {
  return /\b(assigned\s+no\s+task|no\s+task\s+assigned|no\s+action\s+(?:item|required|needed|assigned)|no\s+owner|did\s+not\s+assign|was\s+not\s+assigned|tabled\s+for\s+now)\b/i.test(
    text
  );
}

function capitalizeFirst(s: string): string {
  const t = s.trim();
  if (!t) return t;
  return t[0].toUpperCase() + t.slice(1);
}

function stripTrailingPeriod(s: string): string {
  return s.trim().replace(/[.;,\s]+$/, "").trim();
}

const MONTH_PATTERN =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";

const FULL_DATE_REGEX = new RegExp(
  `\\b(\\d{1,2}\\s+${MONTH_PATTERN}\\s+\\d{4}|${MONTH_PATTERN}\\s+\\d{1,2},?\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2})\\b`,
  "i"
);

function parsePriority(text: string): Priority {
  const lower = text.toLowerCase();
  if (
    lower.includes("[high]") ||
    /\b(high\s+priority|priority\s*:\s*high|urgent|asap|critical|p0|p1|before market)\b/.test(lower)
  ) {
    return "high";
  }
  if (
    lower.includes("[low]") ||
    /\b(low\s+priority|priority\s*:\s*low|later|nice to have|optional|p3)\b/.test(lower)
  ) {
    return "low";
  }
  return "medium";
}

function stripPriorityPhrase(text: string): string {
  return text
    .replace(/\s*;?\s*(?:high|medium|low)\s+priority\.?/gi, "")
    .replace(/\s*;?\s*priority\s*:\s*(?:high|medium|low)\.?/gi, "")
    .replace(/\s*\((?:high|medium|low)(?:\s+priority)?\)/gi, "")
    .trim();
}

function parseBracketTags(text: string): { cleaned: string; tag: string } {
  const matches = [...text.matchAll(/\[([^\]]+)\]/g)];
  let tag = "";
  for (const m of matches) {
    const val = m[1].trim();
    if (!/^(high|medium|low|citation)$/i.test(val) && !tag) {
      tag = val;
    }
  }
  const cleaned = text.replace(/\s*\[[^\]]+\]/g, "").trim();
  return { cleaned, tag };
}

function parseDueDate(text: string): string {
  // 1) "by 14 August 2026" / "by Aug 14, 2026" / "by 2026-08-14"
  const fullByMatch = text.match(
    new RegExp(
      `\\b(?:by|before|due(?:\\s+on|\\s+by)?)\\s+(\\d{1,2}\\s+${MONTH_PATTERN}\\s+\\d{4}|${MONTH_PATTERN}\\s+\\d{1,2},?\\s+\\d{4}|\\d{4}-\\d{2}-\\d{2})\\b`,
      "i"
    )
  );
  if (fullByMatch?.[1]) {
    return fullByMatch[1].trim().replace(/\s+/g, " ");
  }

  // 2) "by Monday before market open" / "by tomorrow" / "by EOD"
  const relMatch = text.match(
    /\b(?:by|before|due)\s+((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*(?:\s+\d{1,2}(?::\d{2})?\s*(?:am|pm)?|\s+(?:morning|noon|afternoon|evening|night|before market open))?|today|tomorrow|this week|next week|end of week|eod|eow)\b/i
  );
  if (relMatch?.[1]) {
    return relMatch[1].trim().replace(/\s+/g, " ");
  }

  // 3) "by 14 August" (no year)
  const shortMonthBy = text.match(
    new RegExp(`\\b(?:by|before|due)\\s+(\\d{1,2}\\s+${MONTH_PATTERN}|${MONTH_PATTERN}\\s+\\d{1,2})\\b`, "i")
  );
  if (shortMonthBy?.[1]) {
    return shortMonthBy[1].trim().replace(/\s+/g, " ");
  }

  return "Not specified";
}

function extractInlineId(text: string): string {
  const match = text.match(/\b([A-Z]{2,}(?:-[A-Z0-9]{2,})+)\b/);
  return match?.[1] || "";
}

function extractActionFromLine(
  rawLine: string,
  mode: SessionMode
): {
  text: string;
  tag_or_ticker: string;
  owner: string;
  due_date: string;
  priority: Priority;
} | null {
  const cleanedRaw = cleanBullet(rawLine);
  if (!cleanedRaw || isNonTaskClause(cleanedRaw)) return null;

  const priority = parsePriority(cleanedRaw);
  const { cleaned: noBrackets, tag: bracketTag } = parseBracketTags(cleanedRaw);
  const due_date = parseDueDate(noBrackets);
  const withoutPriority = stripPriorityPhrase(noBrackets);

  // Pattern A: "Owner: task description"
  const colonOwnerMatch = withoutPriority.match(/^([A-Z][a-zA-Z]{1,18})\s*:\s*(.+)$/);
  // Pattern B: "Owner must/should/will/needs to <task>"
  const verbOwnerMatch = !colonOwnerMatch
    ? withoutPriority.match(
        /^([A-Z][a-zA-Z]{1,18})\s+(?:must|should|will|needs?\s+to|is\s+to|has\s+to)\s+(.+)$/i
      )
    : null;

  const owner = colonOwnerMatch
    ? colonOwnerMatch[1].trim()
    : verbOwnerMatch
      ? verbOwnerMatch[1].trim()
      : "Unassigned";

  let taskText = colonOwnerMatch
    ? colonOwnerMatch[2].trim()
    : verbOwnerMatch
      ? verbOwnerMatch[2].trim()
      : withoutPriority;

  // Clean trailing "by <date>" only if we extracted it into due_date
  if (due_date !== "Not specified") {
    const escaped = due_date.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    taskText = taskText
      .replace(new RegExp(`\\s*\\b(?:by|before|due(?:\\s+on|\\s+by)?)\\s+${escaped}`, "i"), "")
      .trim();
  }

  taskText = capitalizeFirst(stripTrailingPeriod(taskText));
  if (taskText.length < 3) return null;

  const codeMatch = taskText.match(/\b([A-Z]{2,}(?:-[A-Za-z0-9]{2,})+)\b/);
  const tag_or_ticker =
    bracketTag ||
    (codeMatch ? codeMatch[1] : "") ||
    (mode === "investing" ? "Research" : mode === "ai_workshop" ? "Build" : "Action");

  return {
    text: taskText,
    tag_or_ticker,
    owner,
    due_date,
    priority,
  };
}

function splitSections(rawText: string): Record<string, string[]> {
  const lines = rawText.split(/\r?\n/);
  const sections: Record<string, string[]> = { _intro: [] };
  let current = "_intro";

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const lower = line.toLowerCase().replace(/[:*#]+$/g, "").trim();
    // Skip inline labeled prose lines like "Decision: run an internal workshop."
    const isInlineClause =
      /^(decision|action|task|risk|blocker|open question|question|next step)\s*:/i.test(line) &&
      line.length > 18;

    if (!isInlineClause) {
      if (/^(quick recap|recap|summary|overview|tl;?dr|key outcomes)$/i.test(lower)) {
        current = "recap";
        sections[current] ??= [];
        continue;
      }
      if (
        /(key themes|key takeaways|discussion|highlights|topics discussed|main points)/i.test(
          lower
        ) &&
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
      if (/(decisions|agreed|conclusions|pending confirmation)/i.test(lower) && line.length < 60) {
        current = lower.includes("pending") ? "pending" : "decisions";
        sections[current] ??= [];
        continue;
      }
      if (/(action items|tasks|to-do|todo|assignments|owners)/i.test(lower) && line.length < 60) {
        current = "actions";
        sections[current] ??= [];
        continue;
      }
      if (
        /(risks|blockers|red flags|open questions|concerns|watchouts)/i.test(lower) &&
        line.length < 70
      ) {
        current = "risks";
        sections[current] ??= [];
        continue;
      }
      if (/(next steps|follow[- ]?up|checklist|before market|agenda)/i.test(lower) && line.length < 60) {
        current = "next";
        sections[current] ??= [];
        continue;
      }
    }

    sections[current] ??= [];
    sections[current].push(line);
  }

  return sections;
}

/**
 * Extracts labeled inline clauses from prose paragraphs like:
 * "Decision: run workshop. Action: Rowan must draft agenda by 14 Aug 2026; high priority. Risk: room unconfirmed. Open question: which demo?"
 */
function extractInlineClauses(rawText: string): {
  decisions: string[];
  actions: string[];
  risks: string[];
  blockers: string[];
  questions: string[];
  nextSteps: string[];
  otherSentences: string[];
  preamble: string;
} {
  const normalized = rawText.replace(/\r?\n+/g, " ").replace(/\s+/g, " ").trim();
  const labelRegex =
    /(?:^|[.?!]\s+|;\s+)(Decision|Action(?:\s+item)?|Task|Risk|Blocker|Open\s+question|Question|Next\s+step)\s*:\s*/gi;

  const matches: Array<{ label: string; start: number; contentStart: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = labelRegex.exec(normalized)) !== null) {
    matches.push({
      label: m[1].toLowerCase().replace(/\s+/g, " "),
      start: m.index,
      contentStart: m.index + m[0].length,
    });
  }

  const out = {
    decisions: [] as string[],
    actions: [] as string[],
    risks: [] as string[],
    blockers: [] as string[],
    questions: [] as string[],
    nextSteps: [] as string[],
    otherSentences: [] as string[],
    preamble: matches.length > 0 ? normalized.slice(0, matches[0].start).trim() : "",
  };

  if (matches.length === 0) return out;

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const end = i + 1 < matches.length ? matches[i + 1].start : normalized.length;
    let body = normalized.slice(cur.contentStart, end).trim();

    // If this is the last labeled clause, split off trailing unlabeled commentary sentences
    // (e.g. "which demo should we use? The team discussed refreshments but assigned no task.")
    if (i === matches.length - 1) {
      const sentenceSplit = body.match(/^([^.?]+\?)\s+(.+)$/) || body.match(/^([^.]+\.)\s+([A-Z].+)$/);
      if (sentenceSplit && !/priority/i.test(sentenceSplit[2])) {
        body = sentenceSplit[1].trim();
        out.otherSentences.push(stripTrailingPeriod(sentenceSplit[2].trim()));
      }
    }

    body = body.replace(/^[.,;\s]+/, "").trim();
    if (!body) continue;

    if (cur.label === "decision") {
      out.decisions.push(capitalizeFirst(stripTrailingPeriod(body)));
    } else if (cur.label === "action" || cur.label === "action item" || cur.label === "task") {
      out.actions.push(body);
    } else if (cur.label === "risk") {
      out.risks.push(capitalizeFirst(stripTrailingPeriod(body)));
    } else if (cur.label === "blocker") {
      out.blockers.push(capitalizeFirst(stripTrailingPeriod(body)));
    } else if (cur.label === "open question" || cur.label === "question") {
      out.questions.push(capitalizeFirst(body.endsWith("?") ? body : `${stripTrailingPeriod(body)}?`));
    } else if (cur.label === "next step") {
      out.nextSteps.push(capitalizeFirst(stripTrailingPeriod(body)));
    }
  }

  return out;
}

function extractHeaderField(lines: string[], regex: RegExp): string {
  for (const line of lines) {
    const match = line.match(regex);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function extractMeetingDate(intro: string[], rawText: string, preamble: string): string {
  const explicit = extractHeaderField(intro, /^date\s*:\s*(.+)$/i);
  if (explicit) return explicit;

  const fromPreamble = preamble.match(FULL_DATE_REGEX);
  if (fromPreamble?.[1]) return fromPreamble[1].trim();

  const fromOpening = rawText.slice(0, 320).match(FULL_DATE_REGEX);
  if (fromOpening?.[1]) return fromOpening[1].trim();

  return "Not specified";
}

function extractTitle(
  intro: string[],
  mode: SessionMode,
  preamble: string,
  meetingDate: string
): string {
  const explicit = extractHeaderField(
    intro,
    /^(?:meeting summary|meeting|title|session|subject)\s*:\s*(.+)$/i
  );
  if (explicit) return explicit.slice(0, 96);

  if (preamble) {
    let cleaned = preamble;
    if (meetingDate !== "Not specified") {
      const escaped = meetingDate.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      cleaned = cleaned.replace(new RegExp(`[,\\s—-]+${escaped}$`, "i"), "");
    }
    cleaned = stripTrailingPeriod(cleaned).replace(/\s*[—-]\s*$/, "").trim();
    if (cleaned.length >= 4 && cleaned.length <= 96) {
      return cleaned;
    }
    if (cleaned.length > 96) {
      const cut = cleaned.slice(0, 90);
      const lastSpace = cut.lastIndexOf(" ");
      return `${lastSpace > 40 ? cut.slice(0, lastSpace) : cut}…`;
    }
  }

  const firstMeaningful = intro.find(
    (l) => !/^(date|participants|attendees|host)\s*:/i.test(l) && l.length > 4
  );
  if (firstMeaningful) {
    const firstSentence = firstMeaningful
      .replace(/^#+\s*/, "")
      .split(/\b(?:Decision|Action|Risk|Open\s+question)\s*:/i)[0]
      .split(/(?<=[.?!])\s+/)[0]
      .trim();
    const candidate = stripTrailingPeriod(firstSentence);
    if (candidate.length >= 4) {
      return candidate.length > 92 ? `${candidate.slice(0, 88).trim()}…` : candidate;
    }
  }

  return `${MODE_META[mode].label} — Action Deck`;
}

function extractParticipants(
  intro: string[],
  actionOwners: string[],
  rawText: string
): string {
  const explicit = extractHeaderField(
    intro,
    /^(?:participants|attendees|present)\s*:\s*(.+)$/i
  );
  if (explicit) return explicit;

  // Detect Zoom-style speaker prefixes ("Ritesh Outskill 19:49:28 ...")
  const speakerMatches = rawText.matchAll(
    /^([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z.]+)?)\s+\d{1,2}:\d{2}:\d{2}\b/gm
  );
  const speakers = Array.from(
    new Set([...speakerMatches].map((m) => m[1].trim()))
  ).slice(0, 6);
  if (speakers.length > 0) return speakers.join(", ");

  const realOwners = Array.from(
    new Set(actionOwners.filter((o) => o && o !== "Unassigned" && o !== "Me"))
  );
  if (realOwners.length > 0) return realOwners.join(", ");

  return "Session Participants";
}

export function buildFallbackDeck(
  rawText: string,
  requestedMode: InputMode,
  metaOverride?: Partial<AnalysisMeta>
): DeckPayload {
  const mode = detectSessionMode(rawText, requestedMode);
  const sections = splitSections(rawText);
  const inline = extractInlineClauses(rawText);
  const intro = sections._intro ?? [];

  const allBullets = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^[-*•●]\s+/.test(l) || /^\d+[.)]\s+/.test(l))
    .map(cleanBullet);

  const meeting_date = extractMeetingDate(intro, rawText, inline.preamble);
  const title = extractTitle(intro, mode, inline.preamble, meeting_date);

  // Bias / tone
  let bias_or_tone = "Action-Focused";
  const lower = rawText.toLowerCase();
  if (mode === "investing") {
    if (lower.includes("bullish") && !lower.includes("bearish")) {
      bias_or_tone = "Constructive / Selective";
    } else if (lower.includes("bearish") && !lower.includes("bullish")) {
      bias_or_tone = "Cautious / Defensive";
    } else {
      bias_or_tone = "Tactical / Risk-Managed";
    }
  } else if (mode === "ai_workshop") {
    bias_or_tone = "Hands-On / Ship-First";
  }

  // Decisions (structured + inline prose)
  const confirmed: string[] = [...inline.decisions];
  const evaluating: string[] = [];
  for (const line of (sections.decisions ?? []).map(cleanBullet)) {
    if (/^(under review|evaluating|pending|tbd|maybe)/i.test(line)) {
      evaluating.push(line.replace(/^(under review|evaluating|pending|tbd)\s*:\s*/i, "").trim());
    } else {
      confirmed.push(line.replace(/^confirmed\s*:\s*/i, "").trim());
    }
  }
  for (const line of (sections.pending ?? []).map(cleanBullet)) {
    evaluating.push(line);
  }

  // Action Items (structured section first + inline prose clauses)
  const rawActionLines = [
    ...inline.actions,
    ...(sections.actions ?? []).map(cleanBullet),
  ];

  // Only inspect unsectioned/intro bullets for explicit obligations if no action items were explicitly labeled
  const unsectionedBullets = [...(sections._intro ?? []), ...(sections.recap ?? [])]
    .map((l) => l.trim())
    .filter((l) => /^[-*•●]\s+/.test(l) || /^\d+[.)]\s+/.test(l))
    .map(cleanBullet);

  const actionCandidates =
    rawActionLines.length > 0
      ? rawActionLines
      : unsectionedBullets.filter(
          (b) =>
            !isNonTaskClause(b) &&
            /\b(must|needs? to|should|will|assigned to|todo)\b/i.test(b)
        );

  const action_items = actionCandidates
    .map((line) => extractActionFromLine(line, mode))
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .slice(0, 12);

  // Deduplicate identical tasks
  const seenActions = new Set<string>();
  const dedupedActions = action_items.filter((a) => {
    const k = `${a.owner.toLowerCase()}|${a.text.toLowerCase()}`;
    if (seenActions.has(k)) return false;
    seenActions.add(k);
    return true;
  });

  // Risks, Blockers & Open Questions (structured + inline prose)
  const risks_and_questions: DeckPayload["risks_and_questions"] = [];
  for (const r of inline.risks) risks_and_questions.push({ item: r, type: "risk" });
  for (const b of inline.blockers) risks_and_questions.push({ item: b, type: "blocker" });
  for (const q of inline.questions) {
    risks_and_questions.push({ item: q, type: "open_question" });
  }
  for (const line of (sections.risks ?? []).map(cleanBullet)) {
    if (/^open question/i.test(line) || line.endsWith("?")) {
      risks_and_questions.push({
        item: line.replace(/^open question\s*:\s*/i, "").trim(),
        type: "open_question",
      });
    } else if (/^blocker/i.test(line)) {
      risks_and_questions.push({
        item: line.replace(/^blocker\s*:\s*/i, "").trim(),
        type: "blocker",
      });
    } else {
      risks_and_questions.push({
        item: line.replace(/^risk\s*:\s*/i, "").trim(),
        type: "risk",
      });
    }
  }

  // Highlights (distinct summary bullets — never copy truncated raw prose verbatim across slides)
  const rawHighlights = (sections.highlights ?? []).map(cleanBullet);
  const highlights: DeckPayload["highlights"] = [];

  if (rawHighlights.length > 0) {
    for (let i = 0; i < Math.min(rawHighlights.length, 4); i++) {
      const line = rawHighlights[i];
      const colonIdx = line.indexOf(":");
      if (colonIdx > 3 && colonIdx < 48) {
        highlights.push({
          theme: line.slice(0, colonIdx).trim(),
          bullets: [line.slice(colonIdx + 1).trim()],
        });
      } else {
        highlights.push({
          theme: `Key Takeaway ${i + 1}`,
          bullets: [line],
        });
      }
    }
  } else if (
    confirmed.length > 0 ||
    dedupedActions.length > 0 ||
    risks_and_questions.length > 0 ||
    inline.otherSentences.length > 0
  ) {
    if (confirmed.length > 0) {
      highlights.push({ theme: "Core Decision", bullets: confirmed.slice(0, 3) });
    }
    if (dedupedActions.length > 0) {
      highlights.push({
        theme: "Assigned Actions",
        bullets: dedupedActions.slice(0, 4).map(
          (a) =>
            `${a.owner}: ${a.text}${a.due_date !== "Not specified" ? ` (by ${a.due_date})` : ""}`
        ),
      });
    }
    if (risks_and_questions.length > 0 || inline.otherSentences.length > 0) {
      highlights.push({
        theme: "Key Notes & Open Items",
        bullets: [
          ...risks_and_questions.slice(0, 2).map((r) => r.item),
          ...inline.otherSentences.slice(0, 2),
        ].slice(0, 4),
      });
    }
  } else {
    const recapClean = (sections.recap ?? []).map(cleanBullet).filter(Boolean);
    if (recapClean.length > 0) {
      highlights.push({
        theme: "Meeting Recap",
        bullets: recapClean.slice(0, 3),
      });
    } else if (allBullets.length > 0) {
      highlights.push({
        theme: "Extracted Points",
        bullets: allBullets.slice(0, 4),
      });
    }
  }

  // Spotlight items
  const rawSpotlight = (sections.spotlight ?? []).map(cleanBullet);
  const spotlight_items: DeckPayload["spotlight_items"] = [];

  if (rawSpotlight.length > 0) {
    for (const line of rawSpotlight.slice(0, 6)) {
      const parts = line.split("|").map((p) => p.trim());
      if (parts.length >= 3) {
        spotlight_items.push({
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
          level_or_tip:
            parts[3] ||
            (mode === "investing" ? "Monitor volume & invalidation" : "Apply in next build"),
        });
      } else {
        const colonIdx = line.indexOf(":");
        spotlight_items.push({
          name_or_ticker:
            colonIdx > 1 && colonIdx < 36 ? line.slice(0, colonIdx).trim() : line.slice(0, 32),
          category: mode === "investing" ? "Focus" : mode === "ai_workshop" ? "AI Tool" : "Topic",
          stance: mode === "investing" ? "Watch" : mode === "ai_workshop" ? "Try Now" : "Active",
          note_or_catalyst: colonIdx > 1 && colonIdx < 36 ? line.slice(colonIdx + 1).trim() : line,
          level_or_tip: "",
        });
      }
    }
  } else if (confirmed.length > 0 || extractInlineId(rawText)) {
    const idCode = extractInlineId(rawText);
    if (confirmed.length > 0) {
      spotlight_items.push({
        name_or_ticker: idCode || "Primary Decision",
        category: "Decision",
        stance: "Confirmed",
        note_or_catalyst: confirmed[0],
        level_or_tip: meeting_date !== "Not specified" ? `Session: ${meeting_date}` : "",
      });
    }
    for (const s of inline.otherSentences.slice(0, 2)) {
      spotlight_items.push({
        name_or_ticker: "Discussion Note",
        category: "Note",
        stance: isNonTaskClause(s) ? "No Task" : "Info",
        note_or_catalyst: s,
        level_or_tip: isNonTaskClause(s) ? "Explicitly unassigned" : "",
      });
    }
  }

  // Checklist (derived strictly from explicit next steps or real extracted actions)
  const rawNext = [...inline.nextSteps, ...(sections.next ?? []).map(cleanBullet)];
  const checklist: DeckPayload["checklist"] =
    rawNext.length > 0
      ? rawNext.slice(0, 6).map((label, idx) => ({
          label,
          timing: idx === 0 ? "Next" : "Follow-up",
        }))
      : dedupedActions.slice(0, 5).map((a) => ({
          label: `${a.owner}: ${a.text}`,
          timing: a.due_date,
        }));

  // TL;DR (synthesized, never mid-word raw paste duplication)
  const recapLines = (sections.recap ?? []).map(cleanBullet).filter(Boolean);
  let tldr = "";
  if (recapLines.length > 0) {
    tldr = recapLines.join(" ");
    if (tldr.length > 260) {
      const cut = tldr.slice(0, 255);
      tldr = `${cut.slice(0, cut.lastIndexOf(" ") > 100 ? cut.lastIndexOf(" ") : 255)}…`;
    }
  } else {
    const parts: string[] = [];
    if (confirmed.length > 0) parts.push(`Decision: ${confirmed[0]}.`);
    if (dedupedActions.length > 0) {
      parts.push(
        `${dedupedActions.length} action ${dedupedActions.length === 1 ? "item" : "items"} assigned (${Array.from(
          new Set(dedupedActions.map((a) => a.owner))
        ).join(", ")}).`
      );
    }
    if (risks_and_questions.length > 0) {
      parts.push(`${risks_and_questions.length} risk/open item(s) flagged.`);
    }
    tldr =
      parts.length > 0
        ? parts.join(" ")
        : rawText.replace(/\s+/g, " ").trim().slice(0, 220);
  }

  const attendees = extractParticipants(
    intro,
    dedupedActions.map((a) => a.owner),
    rawText
  );

  const analysis_meta: AnalysisMeta = {
    input_chars: metaOverride?.input_chars ?? rawText.length,
    analyzed_chars: metaOverride?.analyzed_chars ?? rawText.length,
    truncated: metaOverride?.truncated ?? false,
    chunked: metaOverride?.chunked ?? false,
    ...(metaOverride?.ai_error ? { ai_error: metaOverride.ai_error } : {}),
  };

  return {
    title,
    mode,
    meeting_date,
    attendees,
    bias_or_tone,
    tldr,
    key_metrics: [
      { label: "Highlights", value: String(highlights.length) },
      {
        label:
          mode === "investing"
            ? "Tracked Ideas"
            : mode === "ai_workshop"
              ? "Tools & Prompts"
              : "Key Topics",
        value: String(spotlight_items.length),
      },
      { label: "Decisions", value: String(confirmed.length) },
      { label: "Action Items", value: String(dedupedActions.length) },
    ],
    highlights,
    spotlight_title: MODE_META[mode].spotlightLabel,
    spotlight_items,
    decisions: { confirmed, evaluating },
    action_items: dedupedActions,
    risks_and_questions: risks_and_questions.slice(0, 8),
    checklist_title: MODE_META[mode].checklistLabel,
    checklist,
    analysis_meta,
  };
}
