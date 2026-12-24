import { createClient } from 'npm:@supabase/supabase-js@2';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
  };
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(), 'Content-Type': 'application/json' },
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

function rangeStart(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

async function sha256(value: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function authorized(token: string) {
  if (!token) return false;
  const expected = Deno.env.get('ADMIN_TOKEN') ?? '';
  if (expected && token === expected) return true;
  const supabase = adminClient();
  const { data } = await supabase.from('admin_config').select('value_hash').eq('key', 'admin_token').maybeSingle();
  if (!data?.value_hash) return false;
  return (await sha256(token)) === data.value_hash;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders() });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const auth = req.headers.get('authorization') ?? '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!(await authorized(token))) return json({ error: 'unauthorized' }, 401);

  let body: Record<string, unknown> = {};
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'invalid-json' }, 400);
  }

  const supabase = adminClient();
  const action = typeof body.action === 'string' ? body.action : 'overview';
  const days = typeof body.days === 'number' ? Math.min(90, Math.max(1, body.days)) : 7;
  const env = body.env === 'all' ? null : typeof body.env === 'string' ? body.env : 'production';
  const gameId = typeof body.game_id === 'string' ? body.game_id : null;
  const since = rangeStart(days);

  if (action === 'set_status') {
    const kind = body.kind === 'report' ? 'report' : body.kind === 'telegram' ? 'telegram' : 'feedback';
    const id = typeof body.id === 'string' || typeof body.id === 'number' ? String(body.id) : '';
    const status = typeof body.status === 'string' ? body.status : '';
    if (!id || !['open', 'reviewing', 'resolved', 'dismissed'].includes(status)) {
      return json({ error: 'invalid-status' }, 400);
    }
    const table =
      kind === 'report' ? 'content_reports' : kind === 'telegram' ? 'telegram_messages' : 'feedback_submissions';
    const { error } = await supabase.from(table).update({ status }).eq('id', id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === 'add_note') {
    const kind = body.kind === 'report' ? 'report' : 'feedback';
    const id = typeof body.id === 'string' ? body.id : '';
    const note = typeof body.body === 'string' ? body.body.trim().slice(0, 1000) : '';
    if (!id || !note) return json({ error: 'invalid-note' }, 400);
    const { error } = await supabase.from('report_notes').insert({
      target_kind: kind,
      target_id: id,
      body: note,
    });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === 'purge') {
    const { error } = await supabase.rpc('purge_expired_beta_data');
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === 'delete_install') {
    const installId = typeof body.install_id === 'string' ? body.install_id.trim() : '';
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(installId)) {
      return json({ error: 'invalid-install-id' }, 400);
    }
    const { error } = await supabase.rpc('delete_beta_install_data', { p_install_id: installId });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  if (action === 'delete_contact') {
    const contact = typeof body.contact === 'string' ? body.contact.trim().slice(0, 120) : '';
    if (!contact) return json({ error: 'invalid-contact' }, 400);
    const { data, error } = await supabase.rpc('delete_beta_contact_data', { p_contact: contact });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, deleted_installs: data ?? 0 });
  }

  if (action === 'delete_telegram') {
    const username = typeof body.username === 'string' ? body.username.trim().slice(0, 64) : '';
    const telegramUserId =
      typeof body.telegram_user_id === 'number' && Number.isFinite(body.telegram_user_id)
        ? Math.trunc(body.telegram_user_id)
        : null;
    if (!username && telegramUserId == null) return json({ error: 'invalid-telegram' }, 400);
    const { data, error } = await supabase.rpc('delete_beta_telegram_data', {
      p_telegram_user_id: telegramUserId,
      p_username: username || null,
    });
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true, deleted_messages: data ?? 0 });
  }

  let installs = supabase.from('installations').select('install_id, first_seen_at, last_seen_at, platform, env, analytics_consent');
  let sessions = supabase.from('app_sessions').select('app_session_id, install_id, started_at, env, is_pwa');
  let games = supabase.from('gameplay_sessions').select('*');
  let events = supabase.from('analytics_events').select('name, game_id, occurred_at, props, env, install_id');
  if (env) {
    installs = installs.eq('env', env);
    sessions = sessions.eq('env', env);
    games = games.eq('env', env);
    events = events.eq('env', env);
  }
  if (gameId) games = games.eq('game_id', gameId);

  const [
    installRows,
    sessionRows,
    gameRows,
    eventRows,
    feedbackRows,
    reportRows,
    ratingRows,
    errorRows,
    noteRows,
    telegramRows,
  ] = await Promise.all([
    installs.gte('last_seen_at', since).limit(5000),
    sessions.gte('started_at', since).limit(5000),
    games.gte('started_at', since).limit(5000),
    events.gte('occurred_at', since).limit(8000),
    supabase.from('feedback_submissions').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('content_reports').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('game_ratings').select('*').gte('created_at', since).limit(1000),
    supabase.from('error_events').select('*').gte('occurred_at', since).order('occurred_at', { ascending: false }).limit(200),
    supabase.from('report_notes').select('*').order('created_at', { ascending: false }).limit(400),
    supabase.from('telegram_messages').select('*').order('created_at', { ascending: false }).limit(200),
  ]);

  const installData = installRows.data ?? [];
  const sessionData = sessionRows.data ?? [];
  const gameData = gameRows.data ?? [];
  const eventData = eventRows.data ?? [];
  const consentedInstalls = new Set(
    installData.filter((row) => row.analytics_consent).map((row) => row.install_id),
  );
  const activeInstalls = new Set(sessionData.map((row) => row.install_id));
  const newInstalls = installData.filter((row) => row.first_seen_at >= since).length;
  const started = gameData.length;
  const completed = gameData.filter((row) => row.outcome === 'completed').length;
  const abandoned = gameData.filter((row) => row.outcome === 'abandoned').length;
  const knownSizes = gameData.filter((row) => row.group_size_known && typeof row.group_size === 'number');
  const participations = knownSizes.reduce((sum, row) => sum + (row.group_size ?? 0), 0);
  const playSeconds = gameData.reduce((sum, row) => sum + (row.active_play_seconds ?? 0), 0);

  const byGame: Record<string, { started: number; completed: number; abandoned: number; play: number; rematch: number }> = {};
  for (const row of gameData) {
    const bucket = (byGame[row.game_id] ??= { started: 0, completed: 0, abandoned: 0, play: 0, rematch: 0 });
    bucket.started += 1;
    if (row.outcome === 'completed') bucket.completed += 1;
    if (row.outcome === 'abandoned') bucket.abandoned += 1;
    bucket.play += row.active_play_seconds ?? 0;
    if (row.rematch_of) bucket.rematch += 1;
  }

  const offlineEvents = eventData.filter((row) => String(row.name).startsWith('offline_'));

  return json({
    labels: {
      installs: 'Estimated installs, not unique people.',
      participations: 'Non-unique player participations.',
    },
    overview: {
      days,
      env: env ?? 'all',
      estimated_installs: activeInstalls.size,
      consented_installs: consentedInstalls.size,
      new_installs: newInstalls,
      returning_installs: Math.max(0, activeInstalls.size - newInstalls),
      app_sessions: sessionData.length,
      games_started: started,
      games_completed: completed,
      games_abandoned: abandoned,
      completion_rate: started ? completed / started : 0,
      known_group_sessions: knownSizes.length,
      unknown_group_sessions: started - knownSizes.length,
      participations,
      average_group_size: knownSizes.length ? participations / knownSizes.length : null,
      average_play_seconds: started ? playSeconds / started : 0,
      open_feedback: (feedbackRows.data ?? []).filter((row) => row.status === 'open').length,
      open_telegram: (telegramRows.data ?? []).filter((row) => row.status === 'open').length,
      open_reports: (reportRows.data ?? []).filter((row) => row.status === 'open').length,
      errors: (errorRows.data ?? []).length,
    },
    games: byGame,
    ratings: ratingRows.data ?? [],
    offline: offlineEvents,
    feedback: feedbackRows.data ?? [],
    telegram: telegramRows.data ?? [],
    reports: reportRows.data ?? [],
    errors: errorRows.data ?? [],
    notes: noteRows.data ?? [],
  });
});
