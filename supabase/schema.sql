-- Meetings Action Deck Database Schema for Supabase Postgres
-- Copy and paste this entire script into your Supabase SQL Editor and click Run.

create extension if not exists "pgcrypto";

-- 1. Decks table: stores the meeting metadata, mode, raw Zoom summary, and 7-slide JSON payload
create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  mode text not null default 'general' check (mode in ('investing', 'ai_workshop', 'general')),
  meeting_date text not null default '',
  attendees text not null default '',
  bias_or_tone text not null default '',
  raw_input text not null,
  slides_json jsonb not null,
  ai_source text not null default 'fallback' check (ai_source in ('gemini', 'fallback')),
  created_at timestamptz not null default now()
);

-- 2. Spotlight items: stocks/frameworks (investing), AI tools/prompts (ai_workshop), or key topics (general)
create table if not exists public.spotlight_items (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  name_or_ticker text not null,
  category text not null default 'Topic',
  stance text not null default 'Watch',
  note_or_catalyst text not null default '',
  level_or_tip text not null default '',
  sort_order int not null default 0
);

-- 3. Action items: normalized so tasks can be toggled Done/Open and filtered cleanly
create table if not exists public.action_items (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  text text not null,
  tag_or_ticker text not null default '',
  owner text not null default 'Me',
  due_date text not null default 'This week',
  priority text not null default 'medium' check (priority in ('high', 'medium', 'low')),
  status text not null default 'open' check (status in ('open', 'done')),
  sort_order int not null default 0,
  updated_at timestamptz not null default now()
);

create index if not exists idx_spotlight_deck_id on public.spotlight_items(deck_id, sort_order);
create index if not exists idx_action_items_deck_id on public.action_items(deck_id, sort_order);
create index if not exists idx_decks_created_at on public.decks(created_at desc);

-- Disable RLS for the hackathon public demo? Better: keep RLS enabled with no anon policies,
-- because all reads/writes go securely through Next.js server API routes using SUPABASE_SERVICE_ROLE_KEY.
alter table public.decks enable row level security;
alter table public.spotlight_items enable row level security;
alter table public.action_items enable row level security;

-- Explicit grants for service_role (needed when "Grant API access to new tables automatically" is unchecked)
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.decks to service_role;
grant select, insert, update, delete on table public.spotlight_items to service_role;
grant select, insert, update, delete on table public.action_items to service_role;
