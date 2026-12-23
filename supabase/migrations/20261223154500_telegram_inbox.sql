-- Telegram support inbox. Public clients cannot read these rows.

create table public.telegram_messages (
  id bigint generated always as identity primary key,
  update_id bigint not null unique,
  chat_id bigint not null,
  telegram_user_id bigint,
  username text,
  first_name text,
  command text,
  message text not null,
  created_at timestamptz not null default now(),
  status text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'dismissed'))
);

create index telegram_messages_created_idx on public.telegram_messages (created_at desc);
create index telegram_messages_status_idx on public.telegram_messages (status, created_at desc);
create index telegram_messages_chat_idx on public.telegram_messages (chat_id, created_at desc);

alter table public.telegram_messages enable row level security;
revoke all on table public.telegram_messages from anon, authenticated, public;
grant select, insert, update, delete on table public.telegram_messages to service_role;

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
  delete from public.telegram_messages where created_at < now() - interval '24 months';
end;
$$;

revoke all on function public.purge_expired_beta_data() from public, anon, authenticated;
grant execute on function public.purge_expired_beta_data() to service_role;
