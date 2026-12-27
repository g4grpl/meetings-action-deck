# Meetings Action Deck

Turn raw **meeting transcripts & AI summaries** (Zoom, Wispr Flow, Google Meet, Teams, Fathom, Otter) into crisp, action-ready **7-slide presentation decks** in seconds — tailored for **Investing & Markets** (e.g., SOIC / TechnoFunda), **AI & Workshops** (e.g., Outskill), and **General Meetings**.

Built for the **AI Orchestrator 48-Hour Hackathon**.

## Features
- **No login wall** — opens immediately in incognito & mobile browsers.
- **3 one-click sample meeting transcripts** for instant testing (*Equity Research Review*, *Outskill AI Workshop*, *Team Strategy Sync*).
- **Adaptive 7-slide deck** — Cover & TL;DR, Key Themes, Smart Spotlight (Stocks/Frameworks | AI Tools/Prompts | Topics), Decisions Made, Interactive Action Items Board, Risks & Open Questions, and Execution Checklist.
- **Interactive Action Tracker** — filter tasks by Owner/Priority and mark items Done right inside Slide 5 with persistent progress.
- **1-Click Export** — Print/Save as landscape PDF (1 slide per page) or copy a WhatsApp/email-ready recap.
- **Server-side AI + zero-fail fallback** — Uses Gemini API (`GEMINI_API_KEY`) with strict Zod JSON validation, falling back seamlessly to a built-in deterministic parser.

## Stack
- **Next.js (App Router, TypeScript, Tailwind CSS)**
- **Supabase Postgres** (`decks`, `spotlight_items`, `action_items`)
- **Gemini API** (`gemini-2.5-flash` default)
- **Vercel**

## Deploy on Vercel
1. Run [`supabase/schema.sql`](supabase/schema.sql) in your Supabase **SQL Editor**.
2. Import this GitHub repository into **Vercel**.
3. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `GEMINI_API_KEY` *(optional for live Gemini extraction)*
4. Click **Deploy**.
