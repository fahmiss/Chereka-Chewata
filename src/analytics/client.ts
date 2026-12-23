import { getSettingsSnapshot } from '../domain/settings/snapshot';
import { INGEST_URL, SUPABASE_PUBLISHABLE_KEY } from './config';
import { getConsent } from './consent';
import {
  APP_VERSION,
  analyticsEnv,
  browserFamily,
  isOnline,
  isPwa,
  platformName,
  referrer,
} from './device';
import { getInstallId, newEventId } from './ids';
import { dropAnalyticsOnly, dropIds, enqueue, hasQueuedId, loadQueue, peekBatch } from './queue';

let flushing = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let flushWaiters: Array<() => void> = [];
let appSessionId: string | null = null;
let setupStartedAt: Record<string, number> = {};

function notifyFlushWaiters() {
  const waiters = flushWaiters;
  flushWaiters = [];
  for (const waiter of waiters) waiter();
}

function scheduleRetry() {
  if (retryTimer || !isOnline()) return;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void flushQueue();
  }, 8000);
}

export function getAppSessionId() {
  return appSessionId;
}

export function markSetupStart(gameId: string) {
  setupStartedAt[gameId] = Date.now();
}

export function takeSetupSeconds(gameId: string) {
  const started = setupStartedAt[gameId];
  delete setupStartedAt[gameId];
  if (!started) return null;
  return Math.max(0, Math.round((Date.now() - started) / 1000));
}

function envelopeMeta() {
  const settings = getSettingsSnapshot();
  return {
    env: analyticsEnv(),
    platform: platformName(),
    browser_family: browserFamily(),
    app_version: APP_VERSION,
    interface_language: settings.interfaceLanguage,
    content_language: settings.contentLanguage,
    is_pwa: isPwa(),
    analytics_consent: getConsent() === 'accepted',
  };
}

export async function track(
  name: string,
  props: Record<string, unknown> = {},
  extra: { gameId?: string; sessionId?: string } = {},
) {
  if (getConsent() !== 'accepted' && name !== 'consent_accept' && name !== 'consent_decline') {
    return;
  }
  await enqueue({
    kind: 'event',
    event_id: newEventId(),
    name,
    occurred_at: new Date().toISOString(),
    game_id: extra.gameId ?? null,
    session_id: extra.sessionId ?? null,
    app_session_id: appSessionId,
    props,
  });
  void flushQueue();
}

export async function submitItem(payload: Record<string, unknown>) {
  await enqueue(payload);
  await flushQueue();
}

export async function submitFeedback(payload: Record<string, unknown>) {
  const submissionId = newEventId();
  await enqueue({ ...payload, kind: 'feedback', submission_id: submissionId });
  if (!isOnline()) {
    scheduleRetry();
    return 'queued' as const;
  }
  await flushQueue();
  return (await hasQueuedId(submissionId)) ? ('queued' as const) : ('sent' as const);
}

export async function recordGameplay(payload: Record<string, unknown>) {
  if (getConsent() !== 'accepted') return;
  await enqueue({ kind: 'gameplay', ...payload });
  void flushQueue();
}

export async function recordError(message: string, stack?: string, extra?: { gameId?: string; phase?: string }) {
  if (getConsent() !== 'accepted') return;
  await enqueue({
    kind: 'error',
    event_id: newEventId(),
    message: message.slice(0, 400),
    stack: stack?.slice(0, 1200) ?? null,
    game_id: extra?.gameId ?? null,
    phase: extra?.phase ?? null,
    occurred_at: new Date().toISOString(),
  });
  void flushQueue();
}

export async function startAppSession() {
  appSessionId = newEventId();
  if (getConsent() === 'accepted') {
    await enqueue({
      kind: 'app_session',
      app_session_id: appSessionId,
      referrer: referrer(),
    });
    await track('app_open', { online: isOnline() });
  }
  void flushQueue();
}

export async function onConsentChanged(accepted: boolean) {
  if (!accepted) {
    await dropAnalyticsOnly();
    await enqueue({
      kind: 'event',
      event_id: newEventId(),
      name: 'consent_decline',
      occurred_at: new Date().toISOString(),
      props: {},
    });
  } else {
    await track('consent_accept');
    await startAppSession();
  }
  await flushQueue();
}

export async function flushQueue() {
  if (flushing) {
    await new Promise<void>((resolve) => {
      flushWaiters.push(resolve);
    });
    await flushQueue();
    return;
  }
  if (!isOnline()) return;
  flushing = true;
  try {
    await loadQueue();
    const batch = await peekBatch(20);
    if (batch.length === 0) return;
    const installId = await getInstallId();
    const response = await fetch(INGEST_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({
        install_id: installId,
        ...envelopeMeta(),
        items: batch.map((item) => item.payload),
      }),
    });
    if (!response.ok) {
      scheduleRetry();
      return;
    }
    const body = (await response.json().catch(() => null)) as { accepted?: unknown } | null;
    const accepted = new Set(
      Array.isArray(body?.accepted) ? body.accepted.filter((id): id is string => typeof id === 'string') : [],
    );
    const drop = batch
      .filter((item) => item.payload.kind !== 'feedback' || accepted.has(item.id))
      .map((item) => item.id);
    await dropIds(drop);
    if (batch.some((item) => item.payload.kind === 'feedback' && !accepted.has(item.id))) {
      scheduleRetry();
    }
    if ((await peekBatch(1)).length > 0 && drop.length > 0) {
      flushing = false;
      notifyFlushWaiters();
      await flushQueue();
      return;
    }
  } catch {
    // Offline or ingest failure must never interrupt play.
    scheduleRetry();
  } finally {
    flushing = false;
    notifyFlushWaiters();
  }
}
