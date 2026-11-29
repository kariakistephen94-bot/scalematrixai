-- Weekly class pages (/training/week-N) and student submissions.
-- Run once in the Supabase SQL Editor, after 001_training_registrations.sql. Safe to re-run.
-- Server-only: browser roles have no access. Weeks are written from the dashboard's Training page;
-- submissions are written by POST /api/training/submissions.

create table if not exists public.sm_training_weeks (
  week int primary key check (week between 1 and 24),
  title text not null check (length(title) between 1 and 200),
  -- [{ "url": "https://youtu.be/...", "title": "Part 1" }]
  videos jsonb not null default '[]'::jsonb check (jsonb_typeof(videos) = 'array'),
  -- Markdown. Screenshots are links to the training-notes storage bucket.
  notes text not null default '' check (length(notes) <= 100000),
  assignment text not null default '' check (length(assignment) <= 20000),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sm_training_weeks enable row level security;
revoke all on public.sm_training_weeks from anon, authenticated;
grant select, insert, update, delete on public.sm_training_weeks to service_role;

-- One row per submission. A student who submits again adds a row; nothing is overwritten.
create table if not exists public.sm_training_submissions (
  id uuid primary key default gen_random_uuid(),
  week int not null references public.sm_training_weeks(week),
  registration_id uuid not null references public.sm_training_registrations(id) on delete cascade,
  body text not null default '' check (length(body) <= 5000),
  -- ["https://..."]
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists sm_training_submissions_week_idx
  on public.sm_training_submissions(week, created_at desc);
create index if not exists sm_training_submissions_student_idx
  on public.sm_training_submissions(registration_id, week);
alter table public.sm_training_submissions enable row level security;
revoke all on public.sm_training_submissions from anon, authenticated;
grant select, insert, update, delete on public.sm_training_submissions to service_role;

-- Screenshots used in lecture notes. Public to read (they appear on the week pages); only the server key can write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('training-notes', 'training-notes', true, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'image/gif'])
on conflict (id) do nothing;
