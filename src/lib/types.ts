import { z } from "zod";

export type SessionMode = "investing" | "ai_workshop" | "general";
export type InputMode = "auto" | SessionMode;
export type Priority = "high" | "medium" | "low";
export type TaskStatus = "open" | "done";

export const HighlightClusterSchema = z.object({
  theme: z.string(),
  bullets: z.array(z.string()).min(1).max(6),
});

export const SpotlightItemInputSchema = z.object({
  name_or_ticker: z.string(),
  category: z.string(),
  stance: z.string(),
  note_or_catalyst: z.string(),
  level_or_tip: z.string(),
});

export const DecisionGroupSchema = z.object({
  confirmed: z.array(z.string()),
  evaluating: z.array(z.string()),
});

export const ActionItemInputSchema = z.object({
  text: z.string(),
  tag_or_ticker: z.string(),
  owner: z.string(),
  due_date: z.string(),
  priority: z.enum(["high", "medium", "low"]),
});

export const RiskItemSchema = z.object({
  item: z.string(),
  type: z.enum(["risk", "blocker", "open_question"]),
});

export const ChecklistItemSchema = z.object({
  label: z.string(),
  timing: z.string(),
});

export const AnalysisMetaSchema = z.object({
  input_chars: z.number().int().nonnegative(),
  analyzed_chars: z.number().int().nonnegative(),
  truncated: z.boolean(),
  chunked: z.boolean().default(false),
  model_used: z.string().optional(),
  ai_error: z.string().optional(),
});

export type AnalysisMeta = z.infer<typeof AnalysisMetaSchema>;

export const DeckPayloadSchema = z.object({
  title: z.string().min(1),
  mode: z.enum(["investing", "ai_workshop", "general"]),
  meeting_date: z.string(),
  attendees: z.string(),
  bias_or_tone: z.string(),
  tldr: z.string(),
  key_metrics: z.array(z.object({ label: z.string(), value: z.string() })).max(4),
  highlights: z.array(HighlightClusterSchema).max(5),
  spotlight_title: z.string(),
  spotlight_items: z.array(SpotlightItemInputSchema).max(8),
  decisions: DecisionGroupSchema,
  action_items: z.array(ActionItemInputSchema).max(12),
  risks_and_questions: z.array(RiskItemSchema).max(8),
  checklist_title: z.string(),
  checklist: z.array(ChecklistItemSchema).max(7),
  analysis_meta: AnalysisMetaSchema.optional(),
});

export type DeckPayload = z.infer<typeof DeckPayloadSchema>;

export interface SpotlightItem {
  id: string;
  deck_id: string;
  name_or_ticker: string;
  category: string;
  stance: string;
  note_or_catalyst: string;
  level_or_tip: string;
  sort_order: number;
}

export interface ActionItem {
  id: string;
  deck_id: string;
  text: string;
  tag_or_ticker: string;
  owner: string;
  due_date: string;
  priority: Priority;
  status: TaskStatus;
  sort_order: number;
}

export interface DeckRecord {
  id: string;
  title: string;
  mode: SessionMode;
  meeting_date: string;
  attendees: string;
  bias_or_tone: string;
  raw_input: string;
  slides_json: DeckPayload;
  ai_source: "gemini" | "fallback";
  storage: "supabase" | "local";
  created_at: string;
  spotlight_items: SpotlightItem[];
  action_items: ActionItem[];
}

export interface DeckSummary {
  id: string;
  title: string;
  mode: SessionMode;
  meeting_date: string;
  bias_or_tone: string;
  ai_source: "gemini" | "fallback";
  storage: "supabase" | "local";
  created_at: string;
  total_tasks: number;
  done_tasks: number;
}

export const MODE_META: Record<
  SessionMode,
  {
    label: string;
    shortLabel: string;
    description: string;
    spotlightLabel: string;
    checklistLabel: string;
  }
> = {
  investing: {
    label: "Investing & Markets",
    shortLabel: "Investing",
    description: "SOIC / TechnoFunda reviews, earnings calls, setups & levels",
    spotlightLabel: "Stocks & Frameworks Spotlight",
    checklistLabel: "Pre-Market & Research Checklist",
  },
  ai_workshop: {
    label: "AI & Workshops",
    shortLabel: "AI Workshop",
    description: "Outskill classes, AI workflows, tools, prompts & builds",
    spotlightLabel: "Tools, Frameworks & Prompts",
    checklistLabel: "Build & Apply Checklist",
  },
  general: {
    label: "General Meeting",
    shortLabel: "General",
    description: "Team syncs, client calls & strategy debriefs",
    spotlightLabel: "Key Topics Spotlight",
    checklistLabel: "Follow-Up Checklist",
  },
};
