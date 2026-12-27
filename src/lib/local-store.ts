import type { DeckRecord, DeckSummary, TaskStatus } from "./types";

const STORAGE_KEY = "actiondeck_local_decks_v1";

function safeRead(): DeckRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DeckRecord[]) : [];
  } catch {
    return [];
  }
}

function safeWrite(decks: DeckRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(decks.slice(0, 25)));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts.
  }
}

export function saveLocalDeck(deck: DeckRecord): void {
  const existing = safeRead().filter((d) => d.id !== deck.id);
  safeWrite([deck, ...existing]);
}

export function getLocalDeck(id: string): DeckRecord | null {
  return safeRead().find((d) => d.id === id) ?? null;
}

export function listLocalDeckSummaries(): DeckSummary[] {
  return safeRead().map((d) => ({
    id: d.id,
    title: d.title,
    mode: d.mode,
    meeting_date: d.meeting_date,
    bias_or_tone: d.bias_or_tone,
    ai_source: d.ai_source,
    storage: "local",
    created_at: d.created_at,
    total_tasks: d.action_items.length,
    done_tasks: d.action_items.filter((t) => t.status === "done").length,
  }));
}

export function updateLocalTaskStatus(
  deckId: string,
  taskId: string,
  status: TaskStatus
): DeckRecord | null {
  const decks = safeRead();
  const idx = decks.findIndex((d) => d.id === deckId);
  if (idx === -1) return null;

  const updated: DeckRecord = {
    ...decks[idx],
    action_items: decks[idx].action_items.map((t) =>
      t.id === taskId ? { ...t, status } : t
    ),
  };
  decks[idx] = updated;
  safeWrite(decks);
  return updated;
}

export function deleteLocalDeck(id: string): void {
  safeWrite(safeRead().filter((d) => d.id !== id));
}
