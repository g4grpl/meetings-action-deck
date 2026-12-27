"use client";

import Link from "next/link";
import { X, Clock, CheckCircle2, Trash2, Sparkles, Database, HardDrive } from "lucide-react";
import { MODE_META, type DeckSummary } from "@/lib/types";

interface SavedDecksDrawerProps {
  open: boolean;
  onClose: () => void;
  decks: DeckSummary[];
  onDelete: (deck: DeckSummary) => void;
}

export function SavedDecksDrawer({
  open,
  onClose,
  decks,
  onDelete,
}: SavedDecksDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end no-print">
      <div
        className="absolute inset-0 bg-slate-950/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Saved Decks</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {decks.length} {decks.length === 1 ? "deck" : "decks"} ready to review
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close saved decks"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {decks.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <Sparkles className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-800">No decks saved yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Paste a meeting transcript or tap any sample session to generate your first deck.
              </p>
            </div>
          ) : (
            decks.map((deck) => {
              const pct =
                deck.total_tasks > 0
                  ? Math.round((deck.done_tasks / deck.total_tasks) * 100)
                  : 0;
              return (
                <div
                  key={deck.id}
                  className="group rounded-2xl border border-slate-200/90 bg-white hover:border-indigo-300 hover:shadow-sm transition p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/deck/${deck.id}`}
                      onClick={onClose}
                      className="flex-1 min-w-0"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-indigo-50 text-indigo-700">
                          {MODE_META[deck.mode]?.shortLabel || "General"}
                        </span>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                          {deck.storage === "supabase" ? (
                            <>
                              <Database className="w-3 h-3" /> Cloud DB
                            </>
                          ) : (
                            <>
                              <HardDrive className="w-3 h-3" /> Local
                            </>
                          )}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition truncate">
                        {deck.title}
                      </h3>
                      <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {deck.meeting_date || "Recent"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {deck.done_tasks}/{deck.total_tasks} done ({pct}%)
                        </span>
                      </div>
                    </Link>
                    <button
                      onClick={() => onDelete(deck)}
                      aria-label={`Delete ${deck.title}`}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
