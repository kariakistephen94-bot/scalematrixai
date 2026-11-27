-- Registrations for the free 5-week class, written by POST /api/training/registrations.
-- Run once in the Supabase SQL Editor. Server-only: browser roles have no access.
create table if not exists public.sm_training_registrations (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (length(email) between 3 and 200),
  name text not null check (length(name) between 1 and 200),
  phone text not null check (length(phone) between 7 and 40),
  country text not null default '' check (length(country) <= 100),
  automation_experience text not null check (automation_experience in ('none','some','experienced')),
  tools_used text not null default '' check (length(tools_used) <= 300),
  goal text not null default '' check (length(goal) <= 1000),
  confirmation_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Safe to re-run: adds the country column if the table was created before it existed.
alter table public.sm_training_registrations
  add column if not exists country text not null default '' check (length(country) <= 100);
create index if not exists sm_training_registrations_created_idx
  on public.sm_training_registrations(created_at desc);
alter table public.sm_training_registrations enable row level security;
revoke all on public.sm_training_registrations from anon, authenticated;
grant select, insert, update, delete on public.sm_training_registrations to service_role;
