-- Student logins for the class pages: passwords, login sessions and password reset links.
-- Run once in the Supabase SQL Editor, after 003_training_questions_scores.sql. Safe to re-run.
-- Server-only: browser roles have no access. Written by /api/training/auth/*.
-- Kept apart from sm_training_registrations so password hashes never show up next to student details.

-- One row per registered student who has set a password. Students set their own on first login.
create table if not exists public.sm_training_accounts (
  registration_id uuid primary key references public.sm_training_registrations(id) on delete cascade,
  -- scrypt$N$r$p$salt$hash, written by lib/training-auth.js. Never a plain password.
  password_hash text not null check (length(password_hash) between 20 and 500),
  -- Wrong passwords in a row. Ten locks the login for 15 minutes; a correct password or a reset clears it.
  failed_attempts int not null default 0 check (failed_attempts >= 0),
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.sm_training_accounts enable row level security;
revoke all on public.sm_training_accounts from anon, authenticated;
grant select, insert, update, delete on public.sm_training_accounts to service_role;

-- One row per logged-in browser. The cookie holds a random token; only its SHA-256 is stored here.
create table if not exists public.sm_training_sessions (
  token_hash text primary key check (length(token_hash) = 64),
  registration_id uuid not null references public.sm_training_registrations(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sm_training_sessions_student_idx
  on public.sm_training_sessions(registration_id);
alter table public.sm_training_sessions enable row level security;
revoke all on public.sm_training_sessions from anon, authenticated;
grant select, insert, update, delete on public.sm_training_sessions to service_role;

-- "Forgot password" links. Each works once and for one hour; only the SHA-256 of the token is stored.
create table if not exists public.sm_training_password_resets (
  token_hash text primary key check (length(token_hash) = 64),
  registration_id uuid not null references public.sm_training_registrations(id) on delete cascade,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists sm_training_password_resets_student_idx
  on public.sm_training_password_resets(registration_id, created_at desc);
alter table public.sm_training_password_resets enable row level security;
revoke all on public.sm_training_password_resets from anon, authenticated;
grant select, insert, update, delete on public.sm_training_password_resets to service_role;
