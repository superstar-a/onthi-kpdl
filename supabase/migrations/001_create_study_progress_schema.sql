-- Supabase PostgreSQL Schema for OnThi Khai Pha Du Lieu (IT1.231.3)
-- Applied to project: onthi-kpdl (ap-southeast-1)

-- 1. User study profile & settings
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  total_study_seconds integer not null default 0 check (total_study_seconds >= 0),
  daily_streak integer not null default 1 check (daily_streak >= 0),
  last_study_date date not null default current_date,
  settings jsonb not null default '{"shuffleOptions": true, "strictMasteryStreak": 2, "includeMdt101InSmartStudy": false}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Per-question adaptive mastery progress
create table if not exists public.user_question_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id text not null,
  attempts integer not null default 0 check (attempts >= 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  wrong_count integer not null default 0 check (wrong_count >= 0),
  streak integer not null default 0 check (streak >= 0),
  level text not null default 'new' check (level in ('new', 'struggling', 'learning', 'mastered')),
  needs_review boolean not null default false,
  confused_count integer not null default 0 check (confused_count >= 0),
  last_attempt_at timestamptz,
  next_due_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create index if not exists user_question_progress_needs_review_idx
  on public.user_question_progress (user_id)
  where needs_review = true;

-- 3. Mock exam history
create table if not exists public.exam_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  mode text not null,
  total_questions integer not null check (total_questions > 0),
  correct_answers integer not null check (correct_answers >= 0),
  duration_sec integer not null check (duration_sec >= 0),
  chapter_breakdown jsonb not null default '{}'::jsonb,
  wrong_question_ids text[] not null default '{}'::text[],
  taken_at timestamptz not null default now()
);

create index if not exists exam_history_user_taken_at_idx
  on public.exam_history (user_id, taken_at desc);

-- Explicit role grants (authenticated only, never anon)
revoke all on public.user_profiles from anon;
revoke all on public.user_question_progress from anon;
revoke all on public.exam_history from anon;

grant select, insert, update, delete on public.user_profiles to authenticated;
grant select, insert, update, delete on public.user_question_progress to authenticated;
grant select, insert, update, delete on public.exam_history to authenticated;

-- Enable Row Level Security on every exposed table
alter table public.user_profiles enable row level security;
alter table public.user_question_progress enable row level security;
alter table public.exam_history enable row level security;

-- RLS policies for user_profiles
create policy "user_profiles_select_own"
  on public.user_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_profiles_insert_own"
  on public.user_profiles for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_profiles_update_own"
  on public.user_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_profiles_delete_own"
  on public.user_profiles for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- RLS policies for user_question_progress
create policy "user_question_progress_select_own"
  on public.user_question_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_question_progress_insert_own"
  on public.user_question_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_question_progress_update_own"
  on public.user_question_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_question_progress_delete_own"
  on public.user_question_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- RLS policies for exam_history
create policy "exam_history_select_own"
  on public.exam_history for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "exam_history_insert_own"
  on public.exam_history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "exam_history_update_own"
  on public.exam_history for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "exam_history_delete_own"
  on public.exam_history for delete
  to authenticated
  using ((select auth.uid()) = user_id);
