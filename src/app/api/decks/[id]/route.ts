import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { DeckPayloadSchema, type ActionItem, type DeckRecord, type SpotlightItem } from "@/lib/types";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 404 });
  }

  const { data: deck, error } = await supabase
    .from("decks")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !deck) {
    return NextResponse.json({ error: "Deck not found" }, { status: 404 });
  }

  const [spotRes, actRes] = await Promise.all([
    supabase
      .from("spotlight_items")
      .select("*")
      .eq("deck_id", id)
      .order("sort_order", { ascending: true }),
    supabase
      .from("action_items")
      .select("*")
      .eq("deck_id", id)
      .order("sort_order", { ascending: true }),
  ]);

  const record: DeckRecord = {
    id: deck.id,
    title: deck.title,
    mode: deck.mode,
    meeting_date: deck.meeting_date,
    attendees: deck.attendees,
    bias_or_tone: deck.bias_or_tone,
    raw_input: deck.raw_input,
    slides_json: deck.slides_json,
    ai_source: deck.ai_source,
    storage: "supabase",
    created_at: deck.created_at,
    spotlight_items: (spotRes.data as SpotlightItem[]) ?? [],
    action_items: (actRes.data as ActionItem[]) ?? [],
  };

  return NextResponse.json({ deck: record });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: true, storage: "local" });
  }

  try {
    const body = await req.json();
    const parsed = DeckPayloadSchema.safeParse(body?.slides_json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid slide payload" }, { status: 400 });
    }

    const { error } = await supabase
      .from("decks")
      .update({
        title: parsed.data.title,
        bias_or_tone: parsed.data.bias_or_tone,
        slides_json: parsed.data,
      })
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, storage: "supabase" });
  } catch {
    return NextResponse.json({ error: "Failed to update deck" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return NextResponse.json({ ok: true, storage: "local" });
  }

  const { error } = await supabase.from("decks").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
