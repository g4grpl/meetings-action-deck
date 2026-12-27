"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Loader2, ArrowLeft } from "lucide-react";
import { DeckViewer } from "@/components/DeckViewer";
import { getLocalDeck } from "@/lib/local-store";
import type { DeckRecord } from "@/lib/types";

function DeckPageContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [deck, setDeck] = useState<DeckRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;

    const load = async () => {
      // Check local storage first for instant offline rendering
      const local = getLocalDeck(id);
      if (local) {
        if (active) {
          setDeck(local);
          setLoading(false);
        }
        return;
      }

      try {
        const res = await fetch(`/api/decks/${id}`);
        if (!res.ok) throw new Error("Not found");
        const data = await res.json();
        if (active) {
          setDeck(data.deck as DeckRecord);
          setLoading(false);
        }
      } catch {
        if (active) {
          setNotFound(true);
          setLoading(false);
        }
      }
    };

    load();
    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7fb]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Loading Action Deck…
        </div>
      </div>
    );
  }

  if (notFound || !deck) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7fb] px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 text-center slide-shadow">
          <h1 className="text-xl font-bold text-slate-900">Deck not found</h1>
          <p className="text-sm text-slate-500 mt-2">
            This deck may have been deleted or was saved only in another browser session.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Meetings Action Deck
          </Link>
        </div>
      </div>
    );
  }

  return <DeckViewer initialDeck={deck} />;
}

export default function DeckPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f6f7fb]">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
            Loading Action Deck…
          </div>
        </div>
      }
    >
      <DeckPageContent />
    </Suspense>
  );
}
