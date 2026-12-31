import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { buildFallbackDeck } from "@/lib/fallback-parser";
import { generateDeckWithGemini } from "@/lib/gemini-parser";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { ActionItem, DeckRecord, SpotlightItem } from "@/lib/types";

export const maxDuration = 60;

const RequestSchema = z.object({
  rawText: z
    .string()
    .min(20, "Please paste at least a short meeting transcript or summary (20+ characters)."),
  mode: z.enum(["auto", "investing", "ai_workshop", "general"]).default("auto"),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = RequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request payload" },
        { status: 400 }
      );
    }

    const { rawText, mode } = parsed.data;

    // Try hardened Gemini AI extraction first; fall back cleanly to our grounded clause parser.
    const geminiResult = await generateDeckWithGemini(rawText, mode);
    const ai_source: "gemini" | "fallback" = geminiResult.payload ? "gemini" : "fallback";
    const slides = geminiResult.payload ?? buildFallbackDeck(rawText, mode, geminiResult.meta);

    const supabase = getSupabaseAdmin();
    if (supabase) {
      const { data: insertedDeck, error: deckError } = await supabase
        .from("decks")
        .insert({
          title: slides.title,
          mode: slides.mode,
          meeting_date: slides.meeting_date,
          attendees: slides.attendees,
          bias_or_tone: slides.bias_or_tone,
          raw_input: rawText,
          slides_json: slides,
          ai_source,
        })
        .select()
        .single();

      if (!deckError && insertedDeck) {
        const deckId = insertedDeck.id as string;

        const spotlightRows = slides.spotlight_items.map((item, idx) => ({
          deck_id: deckId,
          name_or_ticker: item.name_or_ticker,
          category: item.category,
          stance: item.stance,
          note_or_catalyst: item.note_or_catalyst,
          level_or_tip: item.level_or_tip,
          sort_order: idx,
        }));

        const actionRows = slides.action_items.map((item, idx) => ({
          deck_id: deckId,
          text: item.text,
          tag_or_ticker: item.tag_or_ticker,
          owner: item.owner,
          due_date: item.due_date,
          priority: item.priority,
          status: "open",
          sort_order: idx,
        }));

        const [spotRes, actRes] = await Promise.all([
          spotlightRows.length > 0
            ? supabase.from("spotlight_items").insert(spotlightRows).select()
            : Promise.resolve({ data: [] }),
          actionRows.length > 0
            ? supabase.from("action_items").insert(actionRows).select()
            : Promise.resolve({ data: [] }),
        ]);

        const record: DeckRecord = {
          id: deckId,
          title: insertedDeck.title,
          mode: insertedDeck.mode,
          meeting_date: insertedDeck.meeting_date,
          attendees: insertedDeck.attendees,
          bias_or_tone: insertedDeck.bias_or_tone,
          raw_input: insertedDeck.raw_input,
          slides_json: insertedDeck.slides_json,
          ai_source: insertedDeck.ai_source,
          storage: "supabase",
          created_at: insertedDeck.created_at,
          spotlight_items: (spotRes.data as SpotlightItem[]) ?? [],
          action_items: (actRes.data as ActionItem[]) ?? [],
        };

        return NextResponse.json({ deck: record }, { status: 201 });
      }

      if (deckError) {
        console.error(
          JSON.stringify({
            event: "supabase_deck_insert_failed",
            code: deckError.code,
            message: deckError.message,
          })
        );
      }
    }

    // Offline / no-Supabase mode: return full record for localStorage persistence
    const deckId = crypto.randomUUID();
    const record: DeckRecord = {
      id: deckId,
      title: slides.title,
      mode: slides.mode,
      meeting_date: slides.meeting_date,
      attendees: slides.attendees,
      bias_or_tone: slides.bias_or_tone,
      raw_input: rawText,
      slides_json: slides,
      ai_source,
      storage: "local",
      created_at: new Date().toISOString(),
      spotlight_items: slides.spotlight_items.map((item, idx) => ({
        id: crypto.randomUUID(),
        deck_id: deckId,
        ...item,
        sort_order: idx,
      })),
      action_items: slides.action_items.map((item, idx) => ({
        id: crypto.randomUUID(),
        deck_id: deckId,
        ...item,
        status: "open",
        sort_order: idx,
      })),
    };

    return NextResponse.json({ deck: record }, { status: 200 });
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "generate_deck_unhandled_error",
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return NextResponse.json(
      { error: "Unable to generate deck right now. Please try again." },
      { status: 500 }
    );
  }
}
