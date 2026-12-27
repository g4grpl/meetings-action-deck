"use client";

import { useEffect, useState } from "react";
import {
  Presentation,
  FolderKanban,
  CheckCircle2,
  Printer,
  Share2,
  Sparkles,
} from "lucide-react";
import { DeckInputForm } from "@/components/DeckInputForm";
import { SavedDecksDrawer } from "@/components/SavedDecksDrawer";
import { deleteLocalDeck, listLocalDeckSummaries } from "@/lib/local-store";
import type { DeckSummary } from "@/lib/types";

export default function HomePage() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [decks, setDecks] = useState<DeckSummary[]>([]);
  const [supabaseConnected, setSupabaseConnected] = useState(false);

  const loadDecks = async () => {
    const local = listLocalDeckSummaries();
    try {
      const res = await fetch("/api/decks");
      const data = await res.json();
      setSupabaseConnected(Boolean(data.supabaseConfigured));
      const remote: DeckSummary[] = Array.isArray(data.decks) ? data.decks : [];
      const merged = [...remote, ...local.filter((l) => !remote.some((r) => r.id === l.id))];
      setDecks(merged);
    } catch {
      setDecks(local);
    }
  };

  useEffect(() => {
    loadDecks();
  }, []);

  const handleDelete = async (deck: DeckSummary) => {
    if (deck.storage === "local") {
      deleteLocalDeck(deck.id);
    } else {
      await fetch(`/api/decks/${deck.id}`, { method: "DELETE" });
    }
    setDecks((prev) => prev.filter((d) => d.id !== deck.id));
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="h-[3px] w-full slide-top-accent" />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="relative w-9 h-9 rounded-xl bg-[#0b192c] text-white flex items-center justify-center shadow-sm ring-1 ring-emerald-500/20">
              <Presentation className="w-4.5 h-4.5" />
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-white" />
            </div>
            <div>
              <div className="text-base font-bold tracking-tight text-[#0b192c] leading-none">
                Meetings Action Deck
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5 hidden sm:block">
                Transcripts → Executive Slide Decks
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden md:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  supabaseConnected ? "bg-emerald-500" : "bg-amber-400"
                }`}
              />
              {supabaseConnected ? "Supabase connected" : "Local preview mode"}
            </span>
            <button
              onClick={() => {
                loadDecks();
                setDrawerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b192c] hover:bg-[#132d4c] text-white text-xs sm:text-sm font-medium transition shadow-sm"
            >
              <FolderKanban className="w-4 h-4 text-emerald-400" />
              Saved Decks
              {decks.length > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[11px] bg-emerald-500/20 text-emerald-300 font-semibold">
                  {decks.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-16">
        <div className="text-center mb-9 sm:mb-10">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0b192c]/[0.05] border border-[#0b192c]/10 text-[#0b3b5a] text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            Built for Investing Reviews, AI Workshops & Team Calls
          </div>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#0b192c] leading-[1.1]">
            Turn meeting transcripts into{" "}
            <span className="text-emerald-gradient">action-ready slide decks</span>
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Stop letting stock setups, AI frameworks, and action items sit buried in notes.
            Paste any transcript or summary — from Zoom, Wispr Flow, Meet, or Teams — and get
            7 executive slides ready to review, track, and share in seconds.
          </p>
        </div>

        <DeckInputForm />

        {/* Lightweight Value Props */}
        <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              icon: <Presentation className="w-4 h-4 text-emerald-700" />,
              title: "Adaptive 7-Slide Deck",
              desc: "Auto-tailors Slide 3 & the checklist for SOIC/TechnoFunda investing, Outskill AI workshops, or team syncs.",
            },
            {
              icon: <CheckCircle2 className="w-4 h-4 text-teal-700" />,
              title: "Live Action Tracker",
              desc: "Filter tasks by owner or priority and check them Done right inside Slide 5 with persistent progress.",
            },
            {
              icon: (
                <div className="flex items-center gap-1 text-[#0b192c]">
                  <Printer className="w-4 h-4" />
                  <Share2 className="w-3.5 h-3.5" />
                </div>
              ),
              title: "PDF & WhatsApp Export",
              desc: "Print 1 crisp slide per landscape PDF page or copy a concise WhatsApp/email recap in one click.",
            },
          ].map((feat) => (
            <div
              key={feat.title}
              className="rounded-2xl bg-white/90 border border-slate-200/90 p-5 shadow-2xs hover:border-emerald-300/80 transition"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-3">
                {feat.icon}
              </div>
              <h3 className="text-sm font-semibold text-[#0b192c]">{feat.title}</h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{feat.desc}</p>
            </div>
          ))}
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/50 py-5 text-center text-xs text-slate-500">
        Meetings Action Deck · Built for the AI Orchestrator 48-Hour Hackathon · No login required
      </footer>

      <SavedDecksDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        decks={decks}
        onDelete={handleDelete}
      />
    </div>
  );
}
