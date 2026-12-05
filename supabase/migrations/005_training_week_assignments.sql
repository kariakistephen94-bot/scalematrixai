-- More than one assignment in a week (Week 1 Assignment 1, Week 1 Assignment 2, ...).
-- Run once in the Supabase SQL Editor, after 004_training_accounts.sql. Safe to re-run.
-- Until it is run, every week keeps working with its one assignment.

-- Assignment 1 stays in the week's own columns (assignment, questions, max_score).
-- Assignment 2 onwards are listed here in order, so the second entry is Assignment 3:
-- [{ "title": "Build a lead bot", "assignment": "Markdown brief", "questions": [...], "max_score": 100 }]
alter table public.sm_training_weeks
  add column if not exists extra_assignments jsonb not null default '[]'::jsonb check (jsonb_typeof(extra_assignments) = 'array');

-- Which of the week's assignments a submission answers. Everything sent before this was Assignment 1.
alter table public.sm_training_submissions
  add column if not exists assignment_no int not null default 1 check (assignment_no between 1 and 6);
create index if not exists sm_training_submissions_assignment_idx
  on public.sm_training_submissions(registration_id, week, assignment_no);
