const URL = 'https://vdcpqvmbrusbxsklwokc.supabase.co';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_T1R_HOggQ8ajBUiIINsfIA_juDY-JNf';
const installId = crypto.randomUUID();

async function req(path, options = {}) {
  const response = await fetch(`${URL}${path}`, options);
  const text = await response.text();
  let body = text;
  try {
    body = JSON.parse(text);
  } catch {
    // Keep raw text for non-JSON errors.
  }
  return { status: response.status, body };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const ingest = await req('/functions/v1/ingest', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    Origin: 'http://localhost:8081',
  },
  body: JSON.stringify({
    install_id: installId,
    env: 'development',
    platform: 'web',
    analytics_consent: true,
    items: [
      {
        kind: 'event',
        event_id: crypto.randomUUID(),
        name: 'app_open',
        occurred_at: new Date().toISOString(),
        props: { online: true, playerName: 'should-be-stripped' },
      },
      {
        kind: 'feedback',
        feedback_kind: 'general',
        message: 'beta ingest probe',
      },
    ],
  }),
});

assert(ingest.status === 200, `ingest failed: ${ingest.status} ${JSON.stringify(ingest.body)}`);

const tables = ['installations', 'analytics_events', 'feedback_submissions', 'content_reports', 'game_ratings', 'error_events'];
for (const table of tables) {
  const read = await req(`/rest/v1/${table}?select=*&limit=1`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
  });
  assert(read.status === 401 || read.status === 403 || read.status === 404 || (Array.isArray(read.body) && read.body.length === 0), `${table} was readable: ${read.status} ${JSON.stringify(read.body)}`);
}

const denied = await req('/functions/v1/admin-api', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: 'Bearer wrong-token' },
  body: JSON.stringify({ action: 'overview' }),
});
assert(denied.status === 401, `admin api should reject bad tokens, got ${denied.status}`);

console.log('beta ingest checks passed');
