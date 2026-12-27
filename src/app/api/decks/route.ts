import { NextResponse } from "next/server";
import { connection } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { DeckSummary } from "@/lib/types";

export async function GET() {
  // Always read fresh data from Supabase at request time (never prerender statically).
  await connection();

  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ decks: [], supabaseConfigured: false });
  }

  const { data: decks, error } = await supabase
    .from("decks")
    .select(
      "id, title, mode, meeting_date, bias_or_tone, ai_source, created_at, action_items(status)"
    )
    .order("created_at", { ascending: false })
    .limit(25);

  if (error) {
    return NextResponse.json({ decks: [], supabaseConfigured: true, error: error.message });
  }

  const summaries: DeckSummary[] = (decks ?? []).map((d) => {
    const items = Array.isArray(d.action_items) ? d.action_items : [];
    return {
      id: d.id as string,
      title: d.title as string,
      mode: d.mode,
      meeting_date: (d.meeting_date as string) || "",
      bias_or_tone: (d.bias_or_tone as string) || "",
      ai_source: d.ai_source,
      storage: "supabase",
      created_at: d.created_at as string,
      total_tasks: items.length,
      done_tasks: items.filter((i: { status?: string }) => i.status === "done").length,
    };
  });

  return NextResponse.json({ decks: summaries, supabaseConfigured: true });
}
