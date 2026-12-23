/** Public project URL and publishable key. Never put a secret/service-role key here. */
export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://vdcpqvmbrusbxsklwokc.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  'sb_publishable_T1R_HOggQ8ajBUiIINsfIA_juDY-JNf';

export const APP_VERSION = '0.1.0';

export const INGEST_URL = `${SUPABASE_URL}/functions/v1/ingest`;

export const QUEUE_MAX_ITEMS = 200;
export const QUEUE_MAX_BYTES = 180_000;
export const PLAYTIME_HEARTBEAT_MS = 30_000;
export const STALE_SESSION_MS = 6 * 60 * 60 * 1000;
export const RATING_SAMPLE_RATE = 0.25;
export const RATING_COOLDOWN_GAMES = 3;
