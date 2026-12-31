"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Printer,
  Maximize2,
  Minimize2,
  Pencil,
  Database,
  HardDrive,
  Sparkles,
} from "lucide-react";
import { SLIDE_LABELS, SlideRenderer } from "@/components/SlideRenderer";
import { saveLocalDeck, updateLocalTaskStatus } from "@/lib/local-store";
import { formatWhatsAppRecap } from "@/lib/recap-formatter";
import type { DeckPayload, DeckRecord, TaskStatus } from "@/lib/types";

interface DeckViewerProps {
  initialDeck: DeckRecord;
}

export function DeckViewer({ initialDeck }: DeckViewerProps) {
  const [deck, setDeck] = useState<DeckRecord>(initialDeck);
  const [activeSlide, setActiveSlide] = useState(0);
  const [editMode, setEditMode] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [ownerFilter, setOwnerFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [savingNote, setSavingNote] = useState<string | null>(null);

  const goPrev = useCallback(() => setActiveSlide((s) => Math.max(0, s - 1)), []);
  const goNext = useCallback(() => setActiveSlide((s) => Math.min(6, s + 1)), []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      if (e.key === "ArrowLeft") goPrev();
      if (e.key === "ArrowRight") goNext();
      if (e.key === "Escape" && fullscreen) setFullscreen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext, fullscreen]);

  const handleToggleTask = async (taskId: string) => {
    const current = deck.action_items.find((t) => t.id === taskId);
    if (!current) return;
    const nextStatus: TaskStatus = current.status === "done" ? "open" : "done";

    // Optimistic update
    const updatedDeck: DeckRecord = {
      ...deck,
      action_items: deck.action_items.map((t) =>
        t.id === taskId ? { ...t, status: nextStatus } : t
      ),
    };
    setDeck(updatedDeck);

    if (deck.storage === "local") {
      updateLocalTaskStatus(deck.id, taskId, nextStatus);
      return;
    }

    try {
      await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch {
      saveLocalDeck(updatedDeck);
    }
  };

  const handleUpdateSlides = (nextSlides: DeckPayload) => {
    const updatedDeck: DeckRecord = {
      ...deck,
      title: nextSlides.title,
      bias_or_tone: nextSlides.bias_or_tone,
      slides_json: nextSlides,
    };
    setDeck(updatedDeck);
    if (deck.storage === "local") {
      saveLocalDeck(updatedDeck);
    }
  };

  const handleToggleEdit = async () => {
    if (editMode && deck.storage === "supabase") {
      setSavingNote("Saving…");
      try {
        await fetch(`/api/decks/${deck.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slides_json: deck.slides_json }),
        });
        setSavingNote("Saved");
      } catch {
        setSavingNote("Save failed");
      }
      setTimeout(() => setSavingNote(null), 1500);
    }
    setEditMode((v) => !v);
  };

  const handleCopyRecap = async () => {
    const text = formatWhatsAppRecap(deck);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className={fullscreen ? "fixed inset-0 z-50 bg-[#0f172a] overflow-y-auto" : "min-h-screen bg-[#f6f7fb]"}>
      {/* Top Toolbar (hidden on print) */}
      <header
        className={`no-print sticky top-0 z-30 border-b backdrop-blur-md ${
          fullscreen
            ? "bg-slate-900/90 border-slate-800 text-white"
            : "bg-white/90 border-slate-200/80 text-slate-900"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            {!fullscreen && (
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-indigo-700 transition shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">New Deck</span>
              </Link>
            )}
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">{deck.title}</div>
              <div
                className={`flex items-center gap-2 text-[11px] ${
                  fullscreen ? "text-slate-400" : "text-slate-500"
                }`}
              >
                <span className="inline-flex items-center gap-1">
                  {deck.ai_source === "gemini" ? (
                    <>
                      <Sparkles className="w-3 h-3 text-indigo-500" /> Gemini AI
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-amber-500" /> Smart Parser
                    </>
                  )}
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  {deck.storage === "supabase" ? (
                    <>
                      <Database className="w-3 h-3 text-emerald-500" /> Saved in DB
                    </>
                  ) : (
                    <>
                      <HardDrive className="w-3 h-3 text-slate-400" /> Local
                    </>
                  )}
                </span>
                {savingNote && <span className="text-indigo-500 font-medium">· {savingNote}</span>}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              onClick={handleToggleEdit}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                editMode
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : fullscreen
                    ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                    : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400"
              }`}
            >
              <Pencil className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{editMode ? "Done Editing" : "Edit"}</span>
            </button>
            <button
              onClick={handleCopyRecap}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                fullscreen
                  ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="hidden sm:inline">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copy Recap</span>
                </>
              )}
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#0b192c] hover:bg-[#132d4c] text-white transition"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Export PDF</span>
            </button>
            <button
              onClick={() => setFullscreen((v) => !v)}
              aria-label={fullscreen ? "Exit presenter mode" : "Enter presenter mode"}
              className={`p-1.5 rounded-lg border transition ${
                fullscreen
                  ? "border-slate-700 text-slate-200 hover:bg-slate-800"
                  : "border-slate-200 bg-white text-slate-700 hover:border-emerald-400"
              }`}
            >
              {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Interactive Single-Slide Stage (hidden on print) */}
      <main className="no-print max-w-5xl mx-auto px-4 sm:px-6 py-5 sm:py-7">
        {(deck.ai_source === "fallback" || deck.slides_json.analysis_meta?.truncated) && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span>
              {deck.ai_source === "fallback" ? (
                <>
                  <strong>Smart Fallback Parser used:</strong> Live Gemini AI was temporarily unavailable, so clauses were extracted deterministically without inventing tasks.
                  {deck.slides_json.analysis_meta?.ai_error
                    ? ` (${deck.slides_json.analysis_meta.ai_error.slice(0, 120)})`
                    : ""}
                </>
              ) : (
                <>
                  <strong>Partial transcript analyzed:</strong>{" "}
                  {deck.slides_json.analysis_meta?.analyzed_chars?.toLocaleString()} of{" "}
                  {deck.slides_json.analysis_meta?.input_chars?.toLocaleString()} characters were processed.
                </>
              )}
            </span>
          </div>
        )}
        <SlideRenderer
          slideIndex={activeSlide}
          slides={deck.slides_json}
          spotlightItems={deck.spotlight_items}
          actionItems={deck.action_items}
          editMode={editMode}
          onUpdateSlides={handleUpdateSlides}
          onToggleTask={handleToggleTask}
          ownerFilter={ownerFilter}
          priorityFilter={priorityFilter}
          onOwnerFilterChange={setOwnerFilter}
          onPriorityFilterChange={setPriorityFilter}
        />

        {/* Slide Controls */}
        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            onClick={goPrev}
            disabled={activeSlide === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:border-emerald-400 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <span
            className={`text-xs font-medium hidden sm:inline ${
              fullscreen ? "text-slate-400" : "text-slate-500"
            }`}
          >
            Use ← / → arrow keys to present
          </span>

          <button
            onClick={goNext}
            disabled={activeSlide === 6}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0b192c] to-[#0f766e] hover:from-[#132d4c] hover:to-[#0d9488] text-sm font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed transition shadow-sm"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Clickable Slide Thumbnail Rail */}
        <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-2">
          {SLIDE_LABELS.map((label, idx) => {
            const active = idx === activeSlide;
            return (
              <button
                key={label}
                onClick={() => setActiveSlide(idx)}
                className={`shrink-0 px-3 py-2 rounded-xl border text-left transition min-w-[112px] ${
                  active
                    ? "border-emerald-600 bg-[#0b192c] text-white shadow-sm"
                    : fullscreen
                      ? "border-slate-700 bg-slate-800/70 text-slate-300 hover:border-slate-500"
                      : "border-slate-200 bg-white text-slate-600 hover:border-emerald-400"
                }`}
              >
                <div className={`text-[10px] font-bold uppercase ${active ? "text-emerald-300" : "opacity-60"}`}>
                  0{idx + 1}
                </div>
                <div className="text-xs font-semibold truncate">{label}</div>
              </button>
            );
          })}
        </div>
      </main>

      {/* Print-Only Full 7-Slide Export */}
      <div className="hidden print-deck">
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
          <SlideRenderer
            key={idx}
            slideIndex={idx}
            slides={deck.slides_json}
            spotlightItems={deck.spotlight_items}
            actionItems={deck.action_items}
            isPrint
          />
        ))}
      </div>
    </div>
  );
}
