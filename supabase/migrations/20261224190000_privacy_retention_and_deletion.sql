-- Keep contact details usable, run retention on a daily cadence, and support deletion requests.

create table if not exists public.beta_maintenance (
  id integer primary key,
  last_purge_at timestamptz
);

insert into public.beta_maintenance (id, last_purge_at)
values (1, null)
on conflict (id) do nothing;

alter table public.beta_maintenance enable row level security;
revoke all on table public.beta_maintenance from anon, authenticated, public;
grant select, insert, update, delete on table public.beta_maintenance to service_role;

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

  delete from public.report_notes notes
  where (notes.target_kind = 'feedback' and not exists (
      select 1 from public.feedback_submissions feedback where feedback.id = notes.target_id
    ))
    or (notes.target_kind = 'report' and not exists (
      select 1 from public.content_reports report where report.id = notes.target_id
    ));

  delete from public.installations installation
  where installation.last_seen_at < now() - interval '24 months'
    and not exists (select 1 from public.app_sessions where install_id = installation.install_id)
    and not exists (select 1 from public.gameplay_sessions where install_id = installation.install_id)
    and not exists (select 1 from public.analytics_events where install_id = installation.install_id)
    and not exists (select 1 from public.feedback_submissions where install_id = installation.install_id)
    and not exists (select 1 from public.content_reports where install_id = installation.install_id)
    and not exists (select 1 from public.game_ratings where install_id = installation.install_id)
    and not exists (select 1 from public.error_events where install_id = installation.install_id);
end;
$$;

revoke all on function public.purge_expired_beta_data() from public, anon, authenticated;
grant execute on function public.purge_expired_beta_data() to service_role;

create or replace function public.delete_beta_install_data(p_install_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.report_notes
  where target_kind = 'feedback'
    and target_id in (select id from public.feedback_submissions where install_id = p_install_id);

  delete from public.report_notes
  where target_kind = 'report'
    and target_id in (select id from public.content_reports where install_id = p_install_id);

  delete from public.analytics_events where install_id = p_install_id;
  delete from public.error_events where install_id = p_install_id;
  delete from public.game_ratings where install_id = p_install_id;
  delete from public.content_reports where install_id = p_install_id;
  delete from public.feedback_submissions where install_id = p_install_id;
  delete from public.gameplay_sessions where install_id = p_install_id;
  delete from public.app_sessions where install_id = p_install_id;
  delete from public.installations where install_id = p_install_id;
end;
$$;

revoke all on function public.delete_beta_install_data(uuid) from public, anon, authenticated;
grant execute on function public.delete_beta_install_data(uuid) to service_role;

create or replace function public.delete_beta_contact_data(p_contact text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer := 0;
  install uuid;
begin
  if p_contact is null or length(trim(p_contact)) = 0 then
    return 0;
  end if;

  for install in
    select distinct install_id
    from public.feedback_submissions
    where contact is not null
      and lower(contact) = lower(trim(p_contact))
      and install_id is not null
  loop
    perform public.delete_beta_install_data(install);
    deleted_count := deleted_count + 1;
  end loop;

  delete from public.feedback_submissions
  where contact is not null
    and lower(contact) = lower(trim(p_contact));

  return deleted_count;
end;
$$;

revoke all on function public.delete_beta_contact_data(text) from public, anon, authenticated;
grant execute on function public.delete_beta_contact_data(text) to service_role;

create or replace function public.delete_beta_telegram_data(p_telegram_user_id bigint, p_username text)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer := 0;
begin
  delete from public.telegram_messages
  where (p_telegram_user_id is not null and telegram_user_id = p_telegram_user_id)
     or (p_username is not null and length(trim(p_username)) > 0 and lower(username) = lower(trim(both '@' from p_username)));

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function public.delete_beta_telegram_data(bigint, text) from public, anon, authenticated;
grant execute on function public.delete_beta_telegram_data(bigint, text) to service_role;
