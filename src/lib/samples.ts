import type { SessionMode } from "./types";

export interface SampleSession {
  id: string;
  label: string;
  subtitle: string;
  mode: SessionMode;
  text: string;
}

export const SAMPLE_SESSIONS: SampleSession[] = [
  {
    id: "soic-technofunda",
    label: "Equity Research Review",
    subtitle: "SOIC / TechnoFunda Session",
    mode: "investing",
    text: `Meeting Summary: Weekend TechnoFunda Sector & Earnings Review
Date: Dec 26, 2026
Participants: Manoj, Rohit, Ananya, Karan

Quick Recap
The group reviewed Q2/Q3 FY27 earnings inflection themes across defense electronics, specialty chemicals, and capital goods. Emphasis was placed on combining TechnoFunda triggers (relative strength above the 50-DMA with rising institutional volume) alongside fundamental earnings acceleration and clean balance sheets.

Key Themes Discussed
- Earnings Acceleration Framework: Focus on companies delivering >25% YoY PAT growth with operating margin expansion of at least 150 bps rather than chasing low-margin revenue stories.
- Defense & Power Transmission Order Books: Multi-year visibility remains intact, though execution delays in component imports could cause quarter-to-quarter lumpiness.
- Position Sizing Discipline: Avoid adding fresh positions into extended breakouts (>12% above base pivot); prefer pullbacks to the 21-EMA with tight invalidation.

Stocks & Frameworks Covered
- BEL (Bharat Electronics) | Bullish | Strong order book visibility and margin resilience; await pullback near 21-EMA pivot before scaling.
- Kilburn Engineering | Watch | Niche drying-equipment play with expanding inquiry pipeline; monitor Q3 execution and working capital days.
- Gufic Biosciences | Watch | Lyophilized injectable ramp-up gaining traction; wait for weekly close above consolidation zone with volume.
- TechnoFunda 50-DMA + Volume Contraction | Framework | Only initiate starter positions (0.5x) inside tight bases; pyramid after earnings confirmation.

Decisions Made
- Confirmed: Cap single-stock starter allocation at 5% of portfolio until post-earnings volume confirms the breakout.
- Confirmed: Review quarterly concall transcripts for order-book-to-bill ratio before adding any industrial name.
- Under Review: Whether to trim overweight exposure in PSU financials if Nifty Bank loses its 50-DMA on closing basis.

Action Items
- Manoj: Read latest BEL concall transcript and update margin sensitivity notes by Monday before market open. [High] [BEL]
- Rohit: Run Chartink relative-strength scan for specialty chemicals breaking out of 12-week bases by Sunday night. [High] [Scan]
- Ananya: Compare Kilburn Engineering receivable days over the last 4 quarters and share a 1-page summary by Tuesday. [Medium] [KILBURN]
- Karan: Audit portfolio stop-loss levels and flag any position trading more than 12% above its pivot by Monday 8:45 AM. [High] [Risk]

Risks & Open Questions
- Risk: Global semiconductor and specialty component lead times could pressure defense delivery schedules in Q4.
- Risk: Broad midcap valuations leave limited margin of safety if earnings miss consensus by even 5-8%.
- Open Question: Will PSU capex momentum sustain at the current pace heading into the upcoming Union Budget?

Next Steps
- Pre-market check on Monday 8:30 AM: Review SGX/Gift Nifty cues, top 3 watchlist pivots, and pre-defined stop losses.
- Log post-earnings triggers in the watchlist sheet before Wednesday's mid-week review.`,
  },
  {
    id: "outskill-ai-workshop",
    label: "Outskill AI Workshop",
    subtitle: "AI Orchestrator Session",
    mode: "ai_workshop",
    text: `Meeting Summary: Outskill AI Orchestrator — Build & Ship Live Session
Date: Dec 26, 2026
Participants: Dileep (Host), Manoj, Workshop Cohort

Quick Recap
The session walked through the 4-step vibe coding workflow: Capture, Critique, Redesign, and Rebuild. Learners focused on picking one narrow user problem, capturing 2-3 reference apps for UI critique, and shipping a working live link with zero login friction instead of building bloated prototypes.

Key Takeaways & Themes
- Capture & Critique First: Never prompt a builder blindly. Screenshot 2-3 real products you admire, ask the AI to interview you with 5 sharp questions, then generate one focused build prompt.
- One Core Feature + Two Small Features: Great 48-hour builds nail one unmistakable "aha" workflow before adding extras. Fix one bug per prompt rather than rewriting everything.
- AI Must Do Real Work: Avoid superficial chatbots; use structured extraction, summarization, or visual transformation that replaces manual effort.
- Ship Public & Mobile-First: Always test your deployed link in an incognito window on your phone without requiring a login wall.

Tools, Frameworks & Prompts Covered
- Gamma / Linear Design Pattern | Try Now | Use calm card layouts, clean status pills, and generous whitespace to make text-heavy apps feel instant.
- Capture → Critique → Rebuild | Framework | 4-step workflow for going from messy idea to polished UI without being a designer.
- Structured JSON Extraction Prompt | Prompt | Force the LLM to output strict JSON arrays (themes, decisions, action items) so UI rendering never breaks.
- Vercel + Supabase Stack | Try Now | Fast free-tier deployment with server-side API routes that keep API keys off the browser.

Decisions Made
- Confirmed: Build Meetings Action Deck as a public no-login web app with 3 realistic sample meeting transcripts for instant judging.
- Confirmed: Keep AI extraction server-side via Gemini API with a deterministic fallback parser so demos never break.
- Under Review: Adding direct webhook auto-import for Zoom, Wispr Flow, and Google Meet after the hackathon.

Action Items
- Manoj: Finalize Meetings Action Deck Plan Doc with 3 reference screenshots and paste the master build prompt by Sunday afternoon. [High] [Plan]
- Manoj: Build and test the 7-slide deck viewer on both desktop and mobile (375px width) by Sunday evening. [High] [Build]
- Manoj: Connect Supabase Postgres, push repo to GitHub, and deploy live link on Vercel by Sunday night. [High] [Deploy]
- Manoj: Record a crisp 3-minute Loom demo (30s problem, 30s features, 2m walkthrough) and verify links in incognito. [Medium] [Loom]

Risks & Open Questions
- Risk: Free-tier AI API rate limits during live judge testing — mitigate with smart fallback parser and clean caching.
- Blocker: Need to ensure PDF export prints cleanly as one slide per landscape page across Chrome/Edge.
- Open Question: Should the default mode auto-detect Investing vs AI Workshop or prompt the user explicitly?

Next Steps
- Submit the final form before Mon 28 Dec, 10:00 AM IST with live link, Loom video, and Plan Doc link.`,
  },
  {
    id: "team-ops-sync",
    label: "Team Strategy Sync",
    subtitle: "General Team Meeting",
    mode: "general",
    text: `Meeting Summary: Weekly Operations & Customer Experience Sync
Date: Dec 27, 2026
Participants: Manoj, Priya, Vikram, Suresh

Quick Recap
Reviewed last week's billing accuracy, turnaround time on vendor reconciliations, and rollout timeline for the automated daily handover checklist. Team agreed to standardize end-of-day shift reports before expanding to the second site.

Key Themes Discussed
- Daily Handover Friction: Voice notes and scattered WhatsApp updates caused 2 missed inventory follow-ups this week.
- Vendor Billing Turnaround: Invoice verification dropped from 3 days to under 24 hours after introducing standardized templates.
- Rollout Readiness: Site managers requested a single-page mobile checklist that works reliably on low-bandwidth connections.

Key Topics Covered
- Shift Handover Checklist | High | Consolidate daily cash, stock, and maintenance notes into one structured summary.
- Vendor Reconciliation SLA | Medium | Target same-day verification for all recurring fuel and supply invoices.
- Mobile UX Training | Low | Run a 15-minute walkthrough with supervisors before Monday's shift change.

Decisions Made
- Confirmed: Adopt the standardized end-of-day template starting Monday morning.
- Confirmed: Archive manual spreadsheet logs once two consecutive weeks pass without discrepancies.
- Under Review: Adding automated WhatsApp reminders for overdue supplier confirmations.

Action Items
- Priya: Share the finalized one-page shift checklist PDF with both site supervisors by Sunday 6:00 PM. [High] [Ops]
- Vikram: Reconcile the 3 pending supplier invoices from Thursday and confirm closing balances by Monday noon. [High] [Billing]
- Suresh: Test the mobile form on Android phones over 4G and log any layout friction by Monday evening. [Medium] [QA]
- Manoj: Review weekly discrepancy metrics during next Friday's ops review. [Low] [Review]

Risks & Open Questions
- Risk: Supervisors may revert to WhatsApp voice notes during peak hours if the checklist takes longer than 2 minutes.
- Open Question: Who owns escalation when a supplier disputes an invoice total after hours?

Next Steps
- Run a quick 10-minute standup on Tuesday to verify Monday's handover completion rate.`,
  },
];
