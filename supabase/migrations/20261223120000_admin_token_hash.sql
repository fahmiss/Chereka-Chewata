-- Fallback admin auth when Edge Function secrets cannot be set from this account.
create table if not exists public.admin_config (
  key text primary key,
  value_hash text not null
);

alter table public.admin_config enable row level security;
revoke all on table public.admin_config from anon, authenticated, public;
grant select, insert, update, delete on table public.admin_config to service_role;
