-- Fallback bot credentials when Edge Function secrets cannot be set from this account.
-- Values stay service-role only. Never grant anon or authenticated.

create table if not exists public.telegram_bot_config (
  key text primary key,
  value text not null
);

alter table public.telegram_bot_config enable row level security;
revoke all on table public.telegram_bot_config from anon, authenticated, public;
grant select, insert, update, delete on table public.telegram_bot_config to service_role;

grant usage, select on sequence public.telegram_messages_id_seq to service_role;
