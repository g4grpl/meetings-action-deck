import {
  DeckPayloadSchema,
  MODE_META,
  type DeckPayload,
  type Priority,
  type SessionMode,
} from "./types";

function asString(value: unknown, fallback = ""): string {
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return fallback;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => asString(item))
    .filter((item) => item.length > 0);
}

function normalizeMode(value: unknown, fallback: SessionMode): SessionMode {
  const s = asString(value).toLowerCase().replace(/[\s-]+/g, "_");
  if (s === "investing" || s.includes("invest") || s.includes("market") || s.includes("trading")) {
    return "investing";
  }
  if (s === "ai_workshop" || s.includes("ai") || s.includes("workshop")) {
    return "ai_workshop";
  }
  if (s === "general" || s.includes("team") || s.includes("sync")) {
    return "general";
  }
  return fallback;
}

function normalizePriority(value: unknown): Priority {
  const s = asString(value).toLowerCase();
  if (s.includes("high") || s.includes("urgent") || s.includes("crit") || s === "p0" || s === "p1") {
    return "high";
  }
  if (s.includes("low") || s.includes("minor") || s === "p3") {
    return "low";
  }
  return "medium";
}

function normalizeRiskType(value: unknown): "risk" | "blocker" | "open_question" {
  const s = asString(value).toLowerCase().replace(/[\s-]+/g, "_");
  if (s.includes("question") || s === "q" || s.includes("open")) return "open_question";
  if (s.includes("block") || s.includes("depend")) return "blocker";
  return "risk";
}

/**
 * Defensively normalizes raw LLM JSON output so minor formatting quirks
 * (null fields, capitalized enums, 1 extra array item) never cause an
 * entire valid Gemini response to be discarded in favor of fallback text.
 */
export function sanitizeDeckPayload(
  raw: unknown,
  fallbackMode: SessionMode = "general"
): { payload: DeckPayload | null; error?: string } {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { payload: null, error: "AI output was not a JSON object" };
  }

  const obj = raw as Record<string, unknown>;
  const mode = normalizeMode(obj.mode, fallbackMode);
  const meta = MODE_META[mode];

  const highlights = (Array.isArray(obj.highlights) ? obj.highlights : [])
    .map((h) => {
      if (!h || typeof h !== "object") return null;
      const item = h as Record<string, unknown>;
      const theme = asString(item.theme, "Key Point");
      const bullets = asStringArray(item.bullets).slice(0, 6);
      if (bullets.length === 0) return null;
      return { theme, bullets };
    })
    .filter((x): x is { theme: string; bullets: string[] } => x !== null)
    .slice(0, 5);

  const spotlight_items = (Array.isArray(obj.spotlight_items) ? obj.spotlight_items : [])
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      const item = s as Record<string, unknown>;
      const name_or_ticker = asString(item.name_or_ticker || item.name || item.title);
      if (!name_or_ticker) return null;
      return {
        name_or_ticker,
        category: asString(item.category, mode === "investing" ? "Stock" : mode === "ai_workshop" ? "Tool" : "Topic"),
        stance: asString(item.stance, mode === "investing" ? "Watch" : mode === "ai_workshop" ? "Try Now" : "Active"),
        note_or_catalyst: asString(item.note_or_catalyst || item.note || item.summary),
        level_or_tip: asString(item.level_or_tip || item.tip || item.level),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .slice(0, 8);

  const rawDecisions =
    obj.decisions && typeof obj.decisions === "object"
      ? (obj.decisions as Record<string, unknown>)
      : {};
  const decisions = {
    confirmed: asStringArray(rawDecisions.confirmed).slice(0, 8),
    evaluating: asStringArray(rawDecisions.evaluating).slice(0, 8),
  };

  const action_items = (Array.isArray(obj.action_items) ? obj.action_items : [])
    .map((a) => {
      if (!a || typeof a !== "object") return null;
      const item = a as Record<string, unknown>;
      const text = asString(item.text || item.task || item.action);
      if (!text) return null;
      return {
        text,
        tag_or_ticker: asString(item.tag_or_ticker || item.tag, ""),
        owner: asString(item.owner, "Unassigned"),
        due_date: asString(item.due_date || item.due, "Not specified"),
        priority: normalizePriority(item.priority),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .slice(0, 12);

  const risks_and_questions = (Array.isArray(obj.risks_and_questions) ? obj.risks_and_questions : [])
    .map((r) => {
      if (!r || typeof r !== "object") return null;
      const item = r as Record<string, unknown>;
      const text = asString(item.item || item.text || item.description);
      if (!text) return null;
      return {
        item: text,
        type: normalizeRiskType(item.type),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .slice(0, 8);

  const checklist = (Array.isArray(obj.checklist) ? obj.checklist : [])
    .map((c) => {
      if (!c || typeof c !== "object") return null;
      const item = c as Record<string, unknown>;
      const label = asString(item.label || item.text || item.step);
      if (!label) return null;
      return {
        label,
        timing: asString(item.timing || item.when, "Next"),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .slice(0, 7);

  const key_metrics_raw = (Array.isArray(obj.key_metrics) ? obj.key_metrics : [])
    .map((m) => {
      if (!m || typeof m !== "object") return null;
      const item = m as Record<string, unknown>;
      const label = asString(item.label);
      const value = asString(item.value);
      if (!label || !value) return null;
      return { label, value };
    })
    .filter((x): x is { label: string; value: string } => x !== null)
    .slice(0, 4);

  const key_metrics =
    key_metrics_raw.length > 0
      ? key_metrics_raw
      : [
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
          { label: "Decisions", value: String(decisions.confirmed.length) },
          { label: "Action Items", value: String(action_items.length) },
        ];

  const candidate = {
    title: asString(obj.title, `${meta.label} — Action Deck`).slice(0, 120),
    mode,
    meeting_date: asString(obj.meeting_date || obj.date, "Not specified"),
    attendees: asString(obj.attendees || obj.participants, "Session Participants"),
    bias_or_tone: asString(obj.bias_or_tone || obj.tone, "Action-Focused").slice(0, 40),
    tldr: asString(obj.tldr || obj.summary, ""),
    key_metrics,
    highlights,
    spotlight_title: asString(obj.spotlight_title, meta.spotlightLabel),
    spotlight_items,
    decisions,
    action_items,
    risks_and_questions,
    checklist_title: asString(obj.checklist_title, meta.checklistLabel),
    checklist,
  };

  const validated = DeckPayloadSchema.safeParse(candidate);
  if (!validated.success) {
    return {
      payload: null,
      error: validated.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; "),
    };
  }
  return { payload: validated.data };
}
