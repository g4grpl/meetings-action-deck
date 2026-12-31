"use client";

import {
  Calendar,
  Users,
  CheckCircle2,
  Circle,
  AlertTriangle,
  HelpCircle,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Cpu,
  Target,
  Clock,
  ArrowRight,
  Flag,
} from "lucide-react";
import {
  MODE_META,
  type ActionItem,
  type DeckPayload,
  type Priority,
  type SessionMode,
  type SpotlightItem,
} from "@/lib/types";

export const SLIDE_LABELS = [
  "Cover & TL;DR",
  "Highlights",
  "Spotlight",
  "Decisions",
  "Action Items",
  "Risks & Qs",
  "Checklist",
];

function getStanceClass(stance: string): string {
  const s = stance.toLowerCase();
  if (/bullish|try now|high|buy|core skill/.test(s)) {
    return "bg-emerald-50 text-emerald-800 border-emerald-200";
  }
  if (/watch|medium|framework|prompt/.test(s)) {
    return "bg-sky-50 text-[#0b3b5a] border-sky-200";
  }
  if (/avoid|bearish|cautious/.test(s)) {
    return "bg-rose-50 text-rose-700 border-rose-200";
  }
  return "bg-amber-50 text-amber-800 border-amber-200";
}

function getPriorityClass(priority: Priority): string {
  if (priority === "high") return "bg-rose-50 text-rose-700 border-rose-200";
  if (priority === "medium") return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-slate-100 text-slate-600 border-slate-200";
}

function ModeIcon({ mode, className = "w-4 h-4" }: { mode: SessionMode; className?: string }) {
  if (mode === "investing") return <TrendingUp className={className} />;
  if (mode === "ai_workshop") return <Cpu className={className} />;
  return <Users className={className} />;
}

interface SlideRendererProps {
  slideIndex: number;
  slides: DeckPayload;
  spotlightItems: SpotlightItem[];
  actionItems: ActionItem[];
  editMode?: boolean;
  onUpdateSlides?: (next: DeckPayload) => void;
  onToggleTask?: (taskId: string) => void;
  ownerFilter?: string;
  priorityFilter?: string;
  onOwnerFilterChange?: (val: string) => void;
  onPriorityFilterChange?: (val: string) => void;
  isPrint?: boolean;
}

export function SlideRenderer({
  slideIndex,
  slides,
  spotlightItems,
  actionItems,
  editMode = false,
  onUpdateSlides,
  onToggleTask,
  ownerFilter = "All",
  priorityFilter = "All",
  onOwnerFilterChange,
  onPriorityFilterChange,
  isPrint = false,
}: SlideRendererProps) {
  const modeMeta = MODE_META[slides.mode] ?? MODE_META.general;
  const doneCount = actionItems.filter((t) => t.status === "done").length;
  const progressPct =
    actionItems.length > 0 ? Math.round((doneCount / actionItems.length) * 100) : 0;

  const owners = ["All", ...Array.from(new Set(actionItems.map((t) => t.owner)))];
  const filteredTasks = actionItems.filter((t) => {
    const matchOwner = ownerFilter === "All" || t.owner === ownerFilter;
    const matchPriority = priorityFilter === "All" || t.priority === priorityFilter;
    return matchOwner && matchPriority;
  });

  const frameClass = `relative overflow-hidden bg-white rounded-2xl border border-slate-200/90 slide-shadow w-full flex flex-col justify-between scroll-mt-20 ${
    isPrint ? "print-slide" : "min-h-[460px] sm:min-h-[500px]"
  }`;

  const contentPad = "p-6 sm:p-10 md:p-12 flex flex-col justify-between flex-1";

  const SlideFooter = () => (
    <div className="pt-6 mt-6 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
      <span className="truncate pr-4 font-medium">
        Meetings Action Deck · {slides.title}
      </span>
      <span className="shrink-0 font-bold text-[#0b3b5a]">
        {slideIndex + 1} / 7
      </span>
    </div>
  );

  // Slide 1: Institutional Navy & Emerald Gradient Cover
  if (slideIndex === 0) {
    return (
      <section
        className={`relative overflow-hidden cover-gradient text-white rounded-2xl border border-[#1a3a5c] slide-shadow w-full flex flex-col justify-between p-6 sm:p-10 md:p-12 ${
          isPrint ? "print-slide" : "min-h-[460px] sm:min-h-[500px]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-emerald-300 text-xs font-semibold backdrop-blur-sm">
            <ModeIcon mode={slides.mode} className="w-3.5 h-3.5" />
            {modeMeta.label}
          </span>
          {slides.bias_or_tone && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-100 text-xs font-semibold">
              <Sparkles className="w-3 h-3 text-emerald-300" />
              {slides.bias_or_tone}
            </span>
          )}
        </div>

        <div className="my-auto py-8">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-emerald-300/90 mb-3">
            Executive Briefing Deck
          </div>
          {editMode && onUpdateSlides ? (
            <input
              value={slides.title}
              onChange={(e) => onUpdateSlides({ ...slides, title: e.target.value })}
              className="w-full text-2xl sm:text-4xl font-bold tracking-tight text-white border-b border-emerald-400 focus:outline-none pb-1 bg-white/10 rounded px-2"
            />
          ) : (
            <h1 className="text-2xl sm:text-4xl md:text-[2.7rem] font-bold tracking-tight text-white leading-[1.12]">
              {slides.title}
            </h1>
          )}

          <div className="mt-6 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-sm p-4 sm:p-5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-300 mb-1.5">
              Executive TL;DR
            </div>
            {editMode && onUpdateSlides ? (
              <textarea
                value={slides.tldr}
                onChange={(e) => onUpdateSlides({ ...slides, tldr: e.target.value })}
                rows={3}
                className="w-full text-sm sm:text-base text-slate-100 leading-relaxed bg-white/10 border border-emerald-400/60 rounded-lg p-2 focus:outline-none"
              />
            ) : (
              <p className="text-sm sm:text-base text-slate-100/95 leading-relaxed">
                {slides.tldr}
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {slides.key_metrics.slice(0, 4).map((m) => (
              <div
                key={m.label}
                className="rounded-xl border border-white/15 bg-white/[0.06] backdrop-blur-sm px-4 py-3"
              >
                <div className="text-lg sm:text-xl font-bold text-white leading-tight break-words">
                  {m.value}
                </div>
                <div className="text-[11px] uppercase tracking-wide text-emerald-200/80 mt-1">
                  {m.label}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-300" />
              {slides.meeting_date || "Today"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              {slides.attendees || "Session Participants"}
            </span>
          </div>
          <span className="font-bold text-emerald-300">1 / 7</span>
        </div>
      </section>
    );
  }

  // Slide 2: Key Discussion Highlights
  if (slideIndex === 1) {
    return (
      <section className={frameClass}>
        <div className="h-[4px] w-full slide-top-accent" />
        <div className={contentPad}>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              Slide 02 · Discussion Highlights
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
              Key Themes & Takeaways
            </h2>

            {slides.highlights.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No distinct discussion themes were detected in this input.
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {slides.highlights.map((cluster, idx) => (
                  <div
                    key={`${cluster.theme}-${idx}`}
                    className="rounded-2xl border border-slate-200/90 bg-slate-50/75 p-4 sm:p-5"
                  >
                    <div className="flex items-center gap-2.5 mb-3">
                      <span className="w-7 h-7 rounded-lg bg-[#0b192c] text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                        0{idx + 1}
                      </span>
                      <h3 className="text-sm sm:text-base font-semibold text-[#0b192c]">
                        {cluster.theme}
                      </h3>
                    </div>
                    <ul className="space-y-2">
                      {cluster.bullets.map((b, bIdx) => (
                        <li
                          key={bIdx}
                          className="text-xs sm:text-sm text-slate-600 leading-relaxed flex items-start gap-2"
                        >
                          <ArrowRight className="w-3.5 h-3.5 text-emerald-600 mt-1 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
          <SlideFooter />
        </div>
      </section>
    );
  }

  // Slide 3: Smart Spotlight (Stocks/Frameworks | AI Tools/Prompts | Key Topics)
  if (slideIndex === 2) {
    return (
      <section className={frameClass}>
        <div className="h-[4px] w-full slide-top-accent" />
        <div className={contentPad}>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              Slide 03 · Smart Spotlight ({modeMeta.shortLabel})
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
              {slides.spotlight_title}
            </h2>

            {spotlightItems.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No specific stocks, tools, or spotlight topics were explicitly mentioned in this input.
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {spotlightItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 hover:border-emerald-400 transition flex flex-col justify-between shadow-2xs"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div>
                          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                            {item.category}
                          </span>
                          <h3 className="text-base font-bold text-[#0b192c] leading-snug">
                            {item.name_or_ticker}
                          </h3>
                        </div>
                        <span
                          className={`shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-semibold ${getStanceClass(
                            item.stance
                          )}`}
                        >
                          {item.stance}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.note_or_catalyst}
                      </p>
                    </div>
                    {item.level_or_tip && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 flex items-center gap-1.5">
                        <Target className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{item.level_or_tip}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <SlideFooter />
        </div>
      </section>
    );
  }

  // Slide 4: Decisions Made
  if (slideIndex === 3) {
    return (
      <section className={frameClass}>
        <div className="h-[4px] w-full slide-top-accent" />
        <div className={contentPad}>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
              Slide 04 · Alignment
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
              Decisions Made
            </h2>

            <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/55 p-5">
                <h3 className="text-sm font-bold text-emerald-900 flex items-center gap-2 mb-3.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Confirmed Decisions ({slides.decisions.confirmed.length})
                </h3>
                {slides.decisions.confirmed.length === 0 ? (
                  <p className="text-xs text-slate-500">No finalized decisions captured yet.</p>
                ) : (
                  <ul className="space-y-3">
                    {slides.decisions.confirmed.map((d, i) => (
                      <li
                        key={i}
                        className="text-sm text-slate-800 leading-relaxed bg-white rounded-xl border border-emerald-100 p-3 shadow-2xs"
                      >
                        {d}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/45 p-5">
                <h3 className="text-sm font-bold text-amber-900 flex items-center gap-2 mb-3.5">
                  <Clock className="w-4 h-4 text-amber-600" />
                  Still Under Review ({slides.decisions.evaluating.length})
                </h3>
                {slides.decisions.evaluating.length === 0 ? (
                  <p className="text-xs text-slate-500">No pending items left open.</p>
                ) : (
                  <ul className="space-y-3">
                    {slides.decisions.evaluating.map((d, i) => (
                      <li
                        key={i}
                        className="text-sm text-slate-800 leading-relaxed bg-white rounded-xl border border-amber-100 p-3 shadow-2xs"
                      >
                        {d}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
          <SlideFooter />
        </div>
      </section>
    );
  }

  // Slide 5: Interactive Action Items Board
  if (slideIndex === 4) {
    return (
      <section className={frameClass}>
        <div className="h-[4px] w-full slide-top-accent" />
        <div className={contentPad}>
          <div>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
                  Slide 05 · Action Tracker
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
                  Action Items & Ownership
                </h2>
              </div>

              <div className="sm:text-right min-w-[170px]">
                <div className="text-xs font-semibold text-[#0b192c] mb-1">
                  {doneCount} of {actionItems.length} completed ({progressPct}%)
                </div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0b192c] to-emerald-500 rounded-full transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>

            {!isPrint && (
              <div className="mt-5 flex flex-wrap items-center gap-2 no-print">
                <div className="flex flex-wrap items-center gap-1.5">
                  {owners.map((owner) => (
                    <button
                      key={owner}
                      type="button"
                      onClick={() => onOwnerFilterChange?.(owner)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium transition ${
                        ownerFilter === owner
                          ? "bg-[#0b192c] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {owner}
                    </button>
                  ))}
                </div>
                <div className="ml-auto flex items-center gap-1.5">
                  {["All", "high", "medium", "low"].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onPriorityFilterChange?.(p)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize transition ${
                        priorityFilter === p
                          ? "bg-emerald-700 text-white"
                          : "bg-white border border-slate-200 text-slate-600 hover:border-emerald-400"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              {(isPrint ? actionItems : filteredTasks).map((task) => {
                const done = task.status === "done";
                return (
                  <div
                    key={task.id}
                    onClick={() => !isPrint && onToggleTask?.(task.id)}
                    role={isPrint ? undefined : "button"}
                    tabIndex={isPrint ? undefined : 0}
                    onKeyDown={(e) => {
                      if (!isPrint && (e.key === "Enter" || e.key === " ")) {
                        e.preventDefault();
                        onToggleTask?.(task.id);
                      }
                    }}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 transition ${
                      isPrint ? "" : "cursor-pointer"
                    } ${
                      done
                        ? "border-emerald-200 bg-emerald-50/45"
                        : "border-slate-200 bg-white hover:border-emerald-400"
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-300" />
                      )}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p
                        className={`text-sm leading-snug ${
                          done ? "line-through text-slate-400" : "text-[#0b192c] font-medium"
                        }`}
                      >
                        {task.text}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[#0b192c] font-semibold">
                          @{task.owner}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 text-[#0b3b5a] font-medium">
                          Due: {task.due_date}
                        </span>
                        {task.tag_or_ticker && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200 text-slate-600">
                            #{task.tag_or_ticker}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full border font-semibold uppercase tracking-wide ${getPriorityClass(
                            task.priority
                          )}`}
                        >
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {!isPrint && filteredTasks.length === 0 && (
                <div className="text-center py-8 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  {actionItems.length === 0
                    ? "No action items were assigned in this meeting."
                    : "No tasks match that filter."}
                </div>
              )}
              {isPrint && actionItems.length === 0 && (
                <div className="text-center py-8 text-sm text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  No action items were assigned in this meeting.
                </div>
              )}
            </div>
          </div>
          <SlideFooter />
        </div>
      </section>
    );
  }

  // Slide 6: Risks, Red Flags & Open Questions
  if (slideIndex === 5) {
    return (
      <section className={frameClass}>
        <div className="h-[4px] w-full slide-top-accent" />
        <div className={contentPad}>
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.14em] text-rose-600">
              Slide 06 · Watchouts
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
              Risks, Blockers & Open Questions
            </h2>

            {slides.risks_and_questions.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
                No risks, blockers, or open questions were raised in this input.
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {slides.risks_and_questions.map((r, i) => {
                  const isQ = r.type === "open_question";
                  const isBlocker = r.type === "blocker";
                  return (
                    <div
                      key={i}
                      className={`rounded-2xl border p-4 sm:p-5 flex items-start gap-3 ${
                        isQ
                          ? "border-sky-200 bg-sky-50/45"
                          : isBlocker
                            ? "border-amber-200 bg-amber-50/50"
                            : "border-rose-200 bg-rose-50/45"
                      }`}
                    >
                      <div className="mt-0.5 shrink-0">
                        {isQ ? (
                          <HelpCircle className="w-5 h-5 text-[#0b3b5a]" />
                        ) : isBlocker ? (
                          <ShieldAlert className="w-5 h-5 text-amber-600" />
                        ) : (
                          <AlertTriangle className="w-5 h-5 text-rose-600" />
                        )}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                          {isQ ? "Open Question" : isBlocker ? "Blocker" : "Risk / Red Flag"}
                        </div>
                        <p className="text-sm text-slate-800 leading-relaxed">{r.item}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <SlideFooter />
        </div>
      </section>
    );
  }

  // Slide 7: Checklist & Next Steps
  return (
    <section className={frameClass}>
      <div className="h-[4px] w-full slide-top-accent" />
      <div className={contentPad}>
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-700">
            Slide 07 · Ready to Execute
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#0b192c] mt-1 tracking-tight">
            {slides.checklist_title}
          </h2>

          {slides.checklist.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center text-sm text-slate-500">
              No explicit next steps or checklist items were captured.
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {slides.checklist.map((step, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200/90 bg-slate-50/70 px-4 sm:px-5 py-4 flex items-center gap-4"
                >
                  <span className="w-8 h-8 rounded-xl bg-[#0b192c] text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0">
                    0{idx + 1}
                  </span>
                  <p className="flex-1 text-sm sm:text-base font-medium text-[#0b192c] leading-snug">
                    {step.label}
                  </p>
                  <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600 shrink-0">
                    <Flag className="w-3 h-3 text-emerald-600" />
                    {step.timing}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
        <SlideFooter />
      </div>
    </section>
  );
}
