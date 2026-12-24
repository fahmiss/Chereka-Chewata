import { createClient } from 'npm:@supabase/supabase-js@2';

const ALLOWED_ORIGINS = new Set([
  'https://chereka-chewata.vercel.app',
  'http://localhost:8081',
  'http://localhost:19006',
  'http://127.0.0.1:8081',
  'http://127.0.0.1:19006',
]);

const GAME_IDS = new Set([
  'impostor',
  'whos_the_liar',
  'taboo',
  'most_likely',
  'would_you_rather',
  'bomb',
  'quiz',
  'gimbar',
  'mesob',
  'mizan',
  'wink_killer',
  'insider',
  'ewnet_weys_saks',
  'man_negn',
]);

const EVENT_NAMES = new Set([
  'app_open',
  'game_detail_view',
  'setup_start',
  'game_start',
  'game_complete',
  'game_abandon',
  'game_restart',
  'rematch',
  'playtime_heartbeat',
  'offline_download_start',
  'offline_download_complete',
  'offline_download_fail',
  'offline_download_cancel',
  'offline_update',
  'offline_remove',
  'rating_shown',
  'rating_dismissed',
  'consent_accept',
  'consent_decline',
]);

const FORBIDDEN_KEYS = [
  'name',
  'player',
  'players',
  'word',
  'role',
  'roles',
  'vote',
  'votes',
  'answer',
  'answers',
  'slip',
  'slips',
  'secret',
  'displayName',
];

const MAX_BODY = 32_000;
const MAX_ITEMS = 40;

type Json = Record<string, unknown>;

function corsHeaders(origin: string | null) {
  const allowed =
    origin &&
    (ALLOWED_ORIGINS.has(origin) ||
      origin.startsWith('http://localhost:') ||
      origin.startsWith('http://127.0.0.1:'));
  return {
    'Access-Control-Allow-Origin': allowed && origin ? origin : 'https://chereka-chewata.vercel.app',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

function json(body: unknown, status: number, origin: string | null) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  });
}

function adminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  let secret = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const packed = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (!secret && packed) {
    try {
      secret = JSON.parse(packed).default ?? '';
    } catch {
      secret = '';
    }
  }
  if (!url || !secret) throw new Error('missing-server-credentials');
  return createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });
}

function publishableKey() {
  const packed = Deno.env.get('SUPABASE_PUBLISHABLE_KEYS');
  if (packed) {
    try {
      return JSON.parse(packed).default as string;
    } catch {
      // Fall through to the legacy anon key.
    }
  }
  return Deno.env.get('SUPABASE_ANON_KEY') ?? '';
}

function asString(value: unknown, max = 200) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, max);
}

function asUuid(value: unknown) {
  const text = asString(value, 36);
  if (!text) return null;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(text)
    ? text
    : null;
}

function asBool(value: unknown) {
  return typeof value === 'boolean' ? value : null;
}

function asInt(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const next = Math.round(value);
  if (next < min || next > max) return null;
  return next;
}

function asEnv(value: unknown) {
  return value === 'development' || value === 'preview' || value === 'production' ? value : 'production';
}

function scrubObject(value: unknown): Json {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out: Json = {};
  for (const [key, entry] of Object.entries(value as Json)) {
    const lower = key.toLowerCase();
    if (FORBIDDEN_KEYS.some((bad) => lower.includes(bad.toLowerCase()))) continue;
    if (typeof entry === 'string') out[key] = entry.slice(0, 240);
    else if (typeof entry === 'number' && Number.isFinite(entry)) out[key] = entry;
    else if (typeof entry === 'boolean') out[key] = entry;
    else if (Array.isArray(entry)) {
      out[key] = entry
        .filter((item) => typeof item === 'string' || typeof item === 'number')
        .slice(0, 24)
        .map((item) => (typeof item === 'string' ? item.slice(0, 80) : item));
    }
  }
  return out;
}

function scrubText(value: unknown, max: number) {
  const text = asString(value, max);
  if (!text) return null;
  return text.replace(/\b[\w.+-]+@[\w.-]+\.\w+\b/g, '[redacted]');
}

function cleanContact(value: unknown, max: number) {
  return asString(value, max);
}

async function hashKey(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) });
  if (req.method !== 'POST') return json({ error: 'method' }, 405, origin);

  const expected = publishableKey();
  const apiKey = req.headers.get('apikey') ?? '';
  const auth = req.headers.get('authorization') ?? '';
  if (!expected || (apiKey !== expected && auth !== `Bearer ${expected}`)) {
    return json({ error: 'unauthorized' }, 401, origin);
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: 'too-large' }, 413, origin);

  let body: Json;
  try {
    body = JSON.parse(raw) as Json;
  } catch {
    return json({ error: 'invalid-json' }, 400, origin);
  }

  const installId = asUuid(body.install_id);
  if (!installId) return json({ error: 'install-id' }, 400, origin);
  const items = Array.isArray(body.items) ? body.items.slice(0, MAX_ITEMS) : [];
  if (items.length === 0) return json({ error: 'empty' }, 400, origin);

  const supabase = adminClient();
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';
  const ipHash = await hashKey(`ip:${ip}`);
  const now = new Date();

  const limited = await hitLimit(supabase, `install:${installId}`, 80, 10 * 60_000, now)
    || await hitLimit(supabase, `ip:${ipHash}`, 120, 10 * 60_000, now);
  if (limited) return json({ error: 'rate-limited' }, 429, origin);

  const env = asEnv(body.env);
  const platform = asString(body.platform, 24);
  const browserFamily = asString(body.browser_family, 32);
  const appVersion = asString(body.app_version, 24);
  const interfaceLanguage = asString(body.interface_language, 8);
  const contentLanguage = asString(body.content_language, 8);
  const isPwa = asBool(body.is_pwa);
  const consent = asBool(body.analytics_consent) ?? false;

  const { error: installError } = await supabase.from('installations').upsert(
    {
      install_id: installId,
      last_seen_at: now.toISOString(),
      platform,
      browser_family: browserFamily,
      app_version: appVersion,
      interface_language: interfaceLanguage,
      content_language: contentLanguage,
      analytics_consent: consent,
      is_pwa: isPwa,
      env,
    },
    { onConflict: 'install_id' },
  );
  if (installError) return json({ error: 'install-write' }, 500, origin);

  const accepted: string[] = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Json;
    const kind = asString(row.kind, 24);
    try {
      if (kind === 'app_session') {
        const appSessionId = asUuid(row.app_session_id);
        if (!appSessionId) continue;
        await supabase.from('app_sessions').upsert({
          app_session_id: appSessionId,
          install_id: installId,
          last_seen_at: now.toISOString(),
          referrer: asString(row.referrer, 180),
          is_pwa: isPwa,
          platform,
          env,
        });
        accepted.push(appSessionId);
      } else if (kind === 'event') {
        if (!consent && row.name !== 'consent_accept' && row.name !== 'consent_decline') continue;
        const eventId = asUuid(row.event_id);
        const name = asString(row.name, 40);
        if (!eventId || !name || !EVENT_NAMES.has(name)) continue;
        const gameId = asString(row.game_id, 32);
        if (gameId && !GAME_IDS.has(gameId)) continue;
        const occurred = asString(row.occurred_at, 40) ?? now.toISOString();
        const { error } = await supabase.from('analytics_events').upsert(
          {
            event_id: eventId,
            install_id: installId,
            app_session_id: asUuid(row.app_session_id),
            session_id: asString(row.session_id, 80),
            name,
            occurred_at: occurred,
            game_id: gameId,
            props: scrubObject(row.props),
            env,
          },
          { onConflict: 'event_id', ignoreDuplicates: true },
        );
        if (!error) accepted.push(eventId);
      } else if (kind === 'gameplay') {
        if (!consent) continue;
        const sessionId = asString(row.session_id, 80);
        const gameId = asString(row.game_id, 32);
        if (!sessionId || !gameId || !GAME_IDS.has(gameId)) continue;
        const groupSize = asInt(row.group_size, 1, 40);
        const gameplayRow: Record<string, unknown> = {
          session_id: sessionId,
          install_id: installId,
          game_id: gameId,
          last_heartbeat_at: now.toISOString(),
          env,
          content_language: contentLanguage,
          interface_language: interfaceLanguage,
          platform,
          browser_family: browserFamily,
          is_pwa: isPwa,
          app_version: appVersion,
        };
        const startedAt = asString(row.started_at, 40);
        if (startedAt) gameplayRow.started_at = startedAt;
        const endedAt = asString(row.ended_at, 40);
        if (endedAt) gameplayRow.ended_at = endedAt;
        const outcome = asString(row.outcome, 24);
        if (outcome) gameplayRow.outcome = outcome;
        const endReason = asString(row.end_reason, 32);
        if (endReason) gameplayRow.end_reason = endReason;
        const rematchOf = asString(row.rematch_of, 80);
        if (rematchOf) gameplayRow.rematch_of = rematchOf;
        if (groupSize != null) {
          gameplayRow.group_size = groupSize;
          gameplayRow.group_size_known = true;
        }
        if (Array.isArray(row.category_ids)) {
          gameplayRow.category_ids = row.category_ids.filter((id) => typeof id === 'string').slice(0, 24);
        }
        if (Array.isArray(row.content_levels)) {
          gameplayRow.content_levels = row.content_levels.filter((id) => typeof id === 'string').slice(0, 6);
        }
        const quizMode = asString(row.quiz_mode, 24);
        if (quizMode) gameplayRow.quiz_mode = quizMode;
        const quizDifficulty = asString(row.quiz_difficulty, 24);
        if (quizDifficulty) gameplayRow.quiz_difficulty = quizDifficulty;
        const online = asBool(row.online);
        if (online != null) gameplayRow.online = online;
        const setupSeconds = asInt(row.setup_seconds, 0, 86_400);
        if (setupSeconds != null) gameplayRow.setup_seconds = setupSeconds;
        const playSeconds = asInt(row.active_play_seconds, 0, 86_400);
        if (playSeconds != null) gameplayRow.active_play_seconds = playSeconds;
        await supabase.from('gameplay_sessions').upsert(gameplayRow);
        accepted.push(sessionId);
      } else if (kind === 'feedback') {
        const feedbackKind = asString(row.feedback_kind, 16);
        const message = scrubText(row.message, 2000);
        if (!feedbackKind || !['general', 'technical', 'idea'].includes(feedbackKind) || !message) continue;
        const submissionId = asUuid(row.submission_id);
        const feedbackRow = {
          install_id: installId,
          kind: feedbackKind,
          message,
          contact: cleanContact(row.contact, 120),
          interface_language: interfaceLanguage,
          app_version: appVersion,
          game_id: GAME_IDS.has(String(row.game_id)) ? row.game_id : null,
          phase: asString(row.phase, 40),
          platform,
          browser_family: browserFamily,
          online: asBool(row.online),
          env,
          submission_id: submissionId,
        };
        if (submissionId) {
          const { error } = await supabase.from('feedback_submissions').upsert(feedbackRow, {
            onConflict: 'submission_id',
            ignoreDuplicates: true,
          });
          if (!error) accepted.push(submissionId);
        } else {
          const { data } = await supabase.from('feedback_submissions').insert(feedbackRow).select('id').maybeSingle();
          if (data?.id) accepted.push(data.id);
        }
      } else if (kind === 'report') {
        const gameId = asString(row.game_id, 32);
        const cardId = asString(row.card_id, 80);
        const reason = asString(row.reason, 40);
        if (!gameId || !GAME_IDS.has(gameId) || !cardId || !reason) continue;
        const { data } = await supabase
          .from('content_reports')
          .insert({
            install_id: installId,
            game_id: gameId,
            card_id: cardId,
            reason,
            comment: scrubText(row.comment, 500),
            category_id: asString(row.category_id, 40),
            content_language: asString(row.content_language, 8) ?? contentLanguage,
            app_version: appVersion,
            platform,
            env,
          })
          .select('id')
          .maybeSingle();
        if (data?.id) accepted.push(data.id);
      } else if (kind === 'rating') {
        const gameId = asString(row.game_id, 32);
        const score = asInt(row.score, 1, 5);
        if (!gameId || !GAME_IDS.has(gameId) || score == null) continue;
        const { data } = await supabase
          .from('game_ratings')
          .insert({
            install_id: installId,
            session_id: asString(row.session_id, 80),
            game_id: gameId,
            score,
            comment: scrubText(row.comment, 280),
            app_version: appVersion,
            env,
          })
          .select('id')
          .maybeSingle();
        if (data?.id) accepted.push(data.id);
      } else if (kind === 'error') {
        if (!consent) continue;
        const message = scrubText(row.message, 400);
        if (!message) continue;
        const eventId = asUuid(row.event_id);
        await supabase.from('error_events').upsert(
          {
            event_id: eventId,
            install_id: installId,
            message,
            stack: scrubText(row.stack, 1200),
            game_id: GAME_IDS.has(String(row.game_id)) ? row.game_id : null,
            phase: asString(row.phase, 40),
            app_version: appVersion,
            platform,
            browser_family: browserFamily,
            occurred_at: asString(row.occurred_at, 40) ?? now.toISOString(),
            env,
          },
          { onConflict: 'event_id', ignoreDuplicates: true },
        );
        if (eventId) accepted.push(eventId);
      }
    } catch {
      // Keep ingesting the rest of the batch. Analytics must never fail play.
    }
  }

  await maybePurgeExpiredData(supabase);

  return json({ ok: true, accepted }, 200, origin);
});

async function maybePurgeExpiredData(supabase: ReturnType<typeof createClient>) {
  try {
    const { data } = await supabase.from('beta_maintenance').select('last_purge_at').eq('id', 1).maybeSingle();
    const lastPurge = data?.last_purge_at ? new Date(data.last_purge_at).getTime() : 0;
    if (lastPurge && Date.now() - lastPurge < 20 * 60 * 60 * 1000) return;
    const { error } = await supabase.rpc('purge_expired_beta_data');
    if (error) return;
    await supabase.from('beta_maintenance').upsert({
      id: 1,
      last_purge_at: new Date().toISOString(),
    });
  } catch {
    // Retention must never interrupt ingest.
  }
}

async function hitLimit(
  supabase: ReturnType<typeof createClient>,
  bucketKey: string,
  maxHits: number,
  windowMs: number,
  now: Date,
) {
  const { data } = await supabase
    .from('ingest_rate_limits')
    .select('window_started_at, hit_count')
    .eq('bucket_key', bucketKey)
    .maybeSingle();

  const started = data?.window_started_at ? new Date(data.window_started_at).getTime() : 0;
  if (!data || now.getTime() - started > windowMs) {
    await supabase.from('ingest_rate_limits').upsert({
      bucket_key: bucketKey,
      window_started_at: now.toISOString(),
      hit_count: 1,
    });
    return false;
  }
  if ((data.hit_count ?? 0) >= maxHits) return true;
  await supabase
    .from('ingest_rate_limits')
    .update({ hit_count: (data.hit_count ?? 0) + 1 })
    .eq('bucket_key', bucketKey);
  return false;
}
