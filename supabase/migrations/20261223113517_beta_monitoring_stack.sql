-- Beta monitoring: ingest-only public writes, no public reads.
-- Anonymous install ids estimate browsers/app installs, not people.

create extension if not exists pgcrypto;

create table public.installations (
  install_id uuid primary key,
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  platform text,
  browser_family text,
  app_version text,
  interface_language text,
  content_language text,
  analytics_consent boolean not null default false,
  is_pwa boolean,
  env text not null default 'production'
);

create table public.app_sessions (
  app_session_id uuid primary key,
  install_id uuid not null references public.installations (install_id),
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  referrer text,
  is_pwa boolean,
  platform text,
  env text not null default 'production'
);

create table public.gameplay_sessions (
  session_id text primary key,
  install_id uuid not null references public.installations (install_id),
  game_id text not null,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  outcome text,
  end_reason text,
  rematch_of text,
  group_size integer,
  group_size_known boolean not null default false,
  category_ids text[],
  content_levels text[],
  quiz_mode text,
  quiz_difficulty text,
  content_language text,
  interface_language text,
  platform text,
  browser_family text,
  is_pwa boolean,
  online boolean,
  app_version text,
  setup_seconds integer,
  active_play_seconds integer not null default 0,
  last_heartbeat_at timestamptz,
  env text not null default 'production'
);

create table public.analytics_events (
  event_id uuid primary key,
  install_id uuid not null references public.installations (install_id),
  app_session_id uuid,
  session_id text,
  name text not null,
  occurred_at timestamptz not null,
  received_at timestamptz not null default now(),
  game_id text,
  props jsonb not null default '{}'::jsonb,
  env text not null default 'production'
);

create table public.feedback_submissions (
  id uuid primary key default gen_random_uuid(),
  install_id uuid references public.installations (install_id),
  kind text not null check (kind in ('general', 'technical', 'idea')),
  message text not null,
  contact text,
  interface_language text,
  app_version text,
  game_id text,
  phase text,
  platform text,
  browser_family text,
  online boolean,
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  contact_cleared_at timestamptz,
  env text not null default 'production'
);

create table public.content_reports (
  id uuid primary key default gen_random_uuid(),
  install_id uuid references public.installations (install_id),
  game_id text not null,
  card_id text not null,
  reason text not null,
  comment text,
  category_id text,
  content_language text,
  app_version text,
  platform text,
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  env text not null default 'production'
);

create table public.game_ratings (
  id uuid primary key default gen_random_uuid(),
  install_id uuid references public.installations (install_id),
  session_id text,
  game_id text not null,
  score smallint not null check (score between 1 and 5),
  comment text,
  app_version text,
  created_at timestamptz not null default now(),
  env text not null default 'production'
);

create table public.error_events (
  id uuid primary key default gen_random_uuid(),
  event_id uuid unique,
  install_id uuid references public.installations (install_id),
  message text not null,
  stack text,
  game_id text,
  phase text,
  app_version text,
  platform text,
  browser_family text,
  occurred_at timestamptz not null default now(),
  env text not null default 'production'
);

create table public.report_notes (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('feedback', 'report')),
  target_id uuid not null,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.ingest_rate_limits (
  bucket_key text primary key,
  window_started_at timestamptz not null default now(),
  hit_count integer not null default 0
);

create index installations_last_seen_idx on public.installations (last_seen_at desc);
create index installations_env_idx on public.installations (env, last_seen_at desc);
create index app_sessions_install_idx on public.app_sessions (install_id, started_at desc);
create index gameplay_sessions_game_idx on public.gameplay_sessions (game_id, started_at desc);
create index gameplay_sessions_install_idx on public.gameplay_sessions (install_id, started_at desc);
create index gameplay_sessions_heartbeat_idx on public.gameplay_sessions (last_heartbeat_at) where outcome is null;
create index analytics_events_occurred_idx on public.analytics_events (occurred_at desc);
create index analytics_events_name_idx on public.analytics_events (name, occurred_at desc);
create index analytics_events_install_idx on public.analytics_events (install_id, occurred_at desc);
create index feedback_created_idx on public.feedback_submissions (created_at desc);
create index feedback_status_idx on public.feedback_submissions (status, created_at desc);
create index content_reports_card_idx on public.content_reports (game_id, card_id, created_at desc);
create index content_reports_status_idx on public.content_reports (status, created_at desc);
create index game_ratings_game_idx on public.game_ratings (game_id, created_at desc);
create index error_events_occurred_idx on public.error_events (occurred_at desc);
create index report_notes_target_idx on public.report_notes (target_kind, target_id, created_at desc);

alter table public.installations enable row level security;
alter table public.app_sessions enable row level security;
alter table public.gameplay_sessions enable row level security;
alter table public.analytics_events enable row level security;
alter table public.feedback_submissions enable row level security;
alter table public.content_reports enable row level security;
alter table public.game_ratings enable row level security;
alter table public.error_events enable row level security;
alter table public.report_notes enable row level security;
alter table public.ingest_rate_limits enable row level security;

revoke all on table public.installations from anon, authenticated, public;
revoke all on table public.app_sessions from anon, authenticated, public;
revoke all on table public.gameplay_sessions from anon, authenticated, public;
revoke all on table public.analytics_events from anon, authenticated, public;
revoke all on table public.feedback_submissions from anon, authenticated, public;
revoke all on table public.content_reports from anon, authenticated, public;
revoke all on table public.game_ratings from anon, authenticated, public;
revoke all on table public.error_events from anon, authenticated, public;
revoke all on table public.report_notes from anon, authenticated, public;
revoke all on table public.ingest_rate_limits from anon, authenticated, public;

grant select, insert, update, delete on table public.installations to service_role;
grant select, insert, update, delete on table public.app_sessions to service_role;
grant select, insert, update, delete on table public.gameplay_sessions to service_role;
grant select, insert, update, delete on table public.analytics_events to service_role;
grant select, insert, update, delete on table public.feedback_submissions to service_role;
grant select, insert, update, delete on table public.content_reports to service_role;
grant select, insert, update, delete on table public.game_ratings to service_role;
grant select, insert, update, delete on table public.error_events to service_role;
grant select, insert, update, delete on table public.report_notes to service_role;
grant select, insert, update, delete on table public.ingest_rate_limits to service_role;

create or replace function public.purge_expired_beta_data()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.analytics_events where occurred_at < now() - interval '90 days';
  delete from public.error_events where occurred_at < now() - interval '90 days';
  delete from public.app_sessions where last_seen_at < now() - interval '90 days';
  delete from public.ingest_rate_limits where window_started_at < now() - interval '2 days';

  update public.feedback_submissions
    set contact = null, contact_cleared_at = now()
    where contact is not null
      and (status in ('resolved', 'dismissed') or created_at < now() - interval '90 days');

  delete from public.feedback_submissions where created_at < now() - interval '24 months';
  delete from public.content_reports where created_at < now() - interval '24 months';
  delete from public.game_ratings where created_at < now() - interval '24 months';
  delete from public.gameplay_sessions where started_at < now() - interval '24 months';
end;
$$;

revoke all on function public.purge_expired_beta_data() from public, anon, authenticated;
grant execute on function public.purge_expired_beta_data() to service_role;
