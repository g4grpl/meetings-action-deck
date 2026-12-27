import type { DeckRecord } from "./types";

export function formatWhatsAppRecap(deck: DeckRecord): string {
  const { slides_json: s } = deck;
  const openTasks = deck.action_items.filter((t) => t.status !== "done");
  const doneCount = deck.action_items.length - openTasks.length;

  const lines: string[] = [];
  lines.push(`*${s.title}*`);
  lines.push(
    `Date: ${s.meeting_date || "Today"}${s.bias_or_tone ? ` · ${s.bias_or_tone}` : ""}`
  );
  lines.push("");
  lines.push(`*TL;DR:* ${s.tldr}`);
  lines.push("");

  if (deck.spotlight_items.length > 0) {
    lines.push(`*${s.spotlight_title}*`);
    for (const item of deck.spotlight_items.slice(0, 6)) {
      lines.push(
        `• *${item.name_or_ticker}* (${item.stance}) — ${item.note_or_catalyst}`
      );
    }
    lines.push("");
  }

  if (s.decisions.confirmed.length > 0) {
    lines.push("*Decisions Confirmed*");
    for (const d of s.decisions.confirmed) {
      lines.push(`• ${d}`);
    }
    lines.push("");
  }

  lines.push(
    `*Action Items (${doneCount}/${deck.action_items.length} done)*`
  );
  for (const t of deck.action_items) {
    const check = t.status === "done" ? "[x]" : "[ ]";
    const tag = t.tag_or_ticker ? ` #${t.tag_or_ticker}` : "";
    lines.push(
      `${check} ${t.text}${tag} — *${t.owner}* (${t.due_date}, ${t.priority.toUpperCase()})`
    );
  }

  if (s.risks_and_questions.length > 0) {
    lines.push("");
    lines.push("*Watchouts & Open Questions*");
    for (const r of s.risks_and_questions.slice(0, 4)) {
      lines.push(`• ${r.item}`);
    }
  }

  return lines.join("\n");
}
