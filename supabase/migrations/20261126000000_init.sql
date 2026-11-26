-- 0001 init — schema from prd.md §9.4.
-- All access goes through Next.js Route Handlers using the service role key.
-- RLS is enabled with NO policies, and anon/authenticated lose every privilege.

create extension if not exists pgcrypto;

create table public.quiz_sessions (
  id                uuid primary key default gen_random_uuid(),
  nickname          text not null check (char_length(nickname) between 2 and 20),
  team              text check (team is null or char_length(team) between 2 and 30),
  team_slug         text,                       -- normalized (lowercase, no accents) for filtering
  locale            text not null check (locale in ('pt', 'en')),
  question_ids      text[] not null check (cardinality(question_ids) = 15),
  current_index     int  not null default 0 check (current_index between 0 and 15),
  current_served_at timestamptz,                -- when the current question was served
  status            text not null default 'in_progress'
                      check (status in ('in_progress', 'completed', 'expired')),
  score             int  not null default 0 check (score between 0 and 3000),
  correct_count     int  not null default 0 check (correct_count between 0 and 15),
  total_time_ms     int  not null default 0 check (total_time_ms >= 0),
  ip_hash           text,                       -- salted IP hash (never the raw IP)
  created_at        timestamptz not null default now(),
  completed_at      timestamptz,
  check ((status = 'completed') = (completed_at is not null))
);

create table public.session_answers (
  session_id     uuid not null references public.quiz_sessions (id) on delete cascade,
  question_index int  not null check (question_index between 0 and 14),
  question_id    text not null,
  user_answer    boolean,                       -- null = timed out
  correct        boolean not null,
  time_ms        int  not null check (time_ms >= 0),
  points         int  not null check (points between 0 and 250),
  primary key (session_id, question_index)
);

-- Leaderboard (global and per team).
create index quiz_sessions_status_completed_idx
  on public.quiz_sessions (status, completed_at desc);
create index quiz_sessions_team_status_score_idx
  on public.quiz_sessions (team_slug, status, score desc);
-- Rate limit: matches started per ip_hash in the last hour.
create index quiz_sessions_ip_created_idx
  on public.quiz_sessions (ip_hash, created_at desc);
-- Expiry job.
create index quiz_sessions_in_progress_idx
  on public.quiz_sessions (created_at) where status = 'in_progress';

alter table public.quiz_sessions enable row level security;
alter table public.session_answers enable row level security;

revoke all on public.quiz_sessions, public.session_answers from anon, authenticated;

-- Marks sessions in progress for more than 30 minutes as expired. Returns how many changed.
-- Called by the cleanup cron through the service role.
create or replace function public.expire_stale_sessions()
returns integer
language sql
security invoker
set search_path = ''
as $$
  with updated as (
    update public.quiz_sessions
       set status = 'expired'
     where status = 'in_progress'
       and created_at < now() - interval '30 minutes'
    returning 1
  )
  select count(*)::int from updated;
$$;

revoke execute on function public.expire_stale_sessions() from public, anon, authenticated;
grant execute on function public.expire_stale_sessions() to service_role;
