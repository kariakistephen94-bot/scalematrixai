-- Custom assignment questions, the LinkedIn post link, and scores.
-- Run once in the Supabase SQL Editor, after 002_training_weeks.sql. Safe to re-run.

-- Questions are built on the dashboard's Training page, like a form:
-- [{ "id": "q1a2b3", "type": "short|long|choice|checkboxes|dropdown|link", "label": "...", "help": "...",
--    "image": "https://.../training-notes/...", "required": true, "options": ["A", "B"] }]
alter table public.sm_training_weeks
  add column if not exists questions jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array');
alter table public.sm_training_weeks
  add column if not exists max_score int not null default 100 check (max_score between 1 and 1000);

-- Answers keep the question wording as it was when the student answered:
-- [{ "id": "q1a2b3", "label": "...", "type": "choice", "value": "A" }]  (value is a list for checkboxes)
alter table public.sm_training_submissions
  add column if not exists answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array');
-- Every assignment comes with a LinkedIn post about what the student learned that week.
alter table public.sm_training_submissions
  add column if not exists linkedin_url text not null default '' check (length(linkedin_url) <= 500);
alter table public.sm_training_submissions
  add column if not exists score numeric(6, 2) check (score >= 0);
alter table public.sm_training_submissions
  add column if not exists feedback text not null default '' check (length(feedback) <= 5000);
-- When the score email was accepted by Resend. Empty means the student has not been emailed.
alter table public.sm_training_submissions
  add column if not exists score_sent_at timestamptz;
