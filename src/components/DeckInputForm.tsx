"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Upload,
  TrendingUp,
  Cpu,
  Users,
  Wand2,
  Loader2,
  ArrowRight,
  FileText,
} from "lucide-react";
import { SAMPLE_SESSIONS } from "@/lib/samples";
import { saveLocalDeck } from "@/lib/local-store";
import type { DeckRecord, InputMode } from "@/lib/types";

const MODE_OPTIONS: { id: InputMode; label: string; icon: React.ReactNode }[] = [
  { id: "auto", label: "Auto-detect", icon: <Wand2 className="w-3.5 h-3.5" /> },
  {
    id: "investing",
    label: "Investing & Markets",
    icon: <TrendingUp className="w-3.5 h-3.5" />,
  },
  {
    id: "ai_workshop",
    label: "AI & Workshops",
    icon: <Cpu className="w-3.5 h-3.5" />,
  },
  {
    id: "general",
    label: "General Meeting",
    icon: <Users className="w-3.5 h-3.5" />,
  },
];

export function DeckInputForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rawText, setRawText] = useState("");
  const [mode, setMode] = useState<InputMode>("auto");
  const [activeSample, setActiveSample] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_SESSIONS.find((s) => s.id === sampleId);
    if (!sample) return;
    setRawText(sample.text);
    setMode(sample.mode);
    setActiveSample(sample.id);
    setError(null);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setRawText(content);
      setActiveSample(null);
      setError(null);
    } catch {
      setError("Could not read that file. Please upload a .txt, .md, or .vtt file.");
    }
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = rawText.trim();
    if (trimmed.length < 20) {
      setError("Paste a meeting transcript or summary, or pick one of the sample sessions below.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/generate-deck", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: trimmed, mode }),
      });
      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : { error: `Server returned HTTP ${res.status}. Please try again.` };
      if (!res.ok || !data.deck) {
        throw new Error(data.error || "Could not generate deck.");
      }

      const deck = data.deck as DeckRecord;
      // Save locally as well when running without Supabase (or as instant cache).
      if (deck.storage === "local") {
        saveLocalDeck(deck);
      }

      router.push(`/deck/${deck.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Sample Session Chips */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Try a sample meeting transcript
          </span>
          <span className="text-xs text-slate-400">1-click instant demo</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {SAMPLE_SESSIONS.map((sample) => {
            const selected = activeSample === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                onClick={() => handleLoadSample(sample.id)}
                className={`text-left rounded-xl border px-3.5 py-3 transition flex flex-col gap-0.5 ${
                  selected
                    ? "border-emerald-600 bg-emerald-50/70 shadow-sm ring-1 ring-emerald-500/20"
                    : "border-slate-200 bg-white hover:border-[#0b3b5a]/40 hover:bg-slate-50/80"
                }`}
              >
                <span className="text-sm font-semibold text-[#0b192c] flex items-center gap-1.5">
                  {sample.mode === "investing" ? (
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : sample.mode === "ai_workshop" ? (
                    <Cpu className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                  ) : (
                    <Users className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                  )}
                  <span className="truncate">{sample.label}</span>
                </span>
                <span className="text-xs text-slate-500 truncate">{sample.subtitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Paste Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 slide-shadow overflow-hidden">
        <div className="h-[3px] w-full slide-top-accent" />
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0b192c]">
            <FileText className="w-3.5 h-3.5 text-emerald-700" />
            Paste meeting transcript or AI summary
          </div>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,.vtt"
              onChange={handleFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-emerald-500 hover:text-emerald-800 transition"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload .txt / .vtt
            </button>
            {rawText && (
              <button
                type="button"
                onClick={() => {
                  setRawText("");
                  setActiveSample(null);
                  setError(null);
                }}
                className="text-xs text-slate-400 hover:text-slate-700 px-1.5 py-1 transition"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <textarea
          value={rawText}
          onChange={(e) => {
            setRawText(e.target.value);
            if (activeSample) setActiveSample(null);
            if (error) setError(null);
          }}
          placeholder="Paste any meeting transcript or AI summary (Zoom, Wispr Flow, Google Meet, Teams, Fathom, Otter)...&#10;&#10;Tip: Meetings Action Deck separates themes, stocks/tools spotlight, confirmed decisions, risks, and owner-assigned action items into 7 crisp slides."
          rows={9}
          className="w-full px-4 sm:px-5 py-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none resize-y bg-white"
        />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-t border-slate-100 bg-slate-50/60">
          {/* Mode selector pills */}
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5">
            {MODE_OPTIONS.map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                    active
                      ? "bg-[#0b192c] text-white shadow-sm"
                      : "bg-white text-slate-600 border border-slate-200 hover:border-emerald-400"
                  }`}
                >
                  {opt.icon}
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0b192c] to-[#0f766e] hover:from-[#132d4c] hover:to-[#0d9488] disabled:opacity-60 text-white text-sm font-semibold shadow-sm transition cursor-pointer shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Building Deck…
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-emerald-300" />
                Generate Action Deck
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
    </form>
  );
}
