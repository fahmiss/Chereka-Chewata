import { AppState, Platform } from 'react-native';
import { PLAYTIME_HEARTBEAT_MS } from './config';

type Clock = {
  sessionId: string;
  gameId: string;
  accumulatedMs: number;
  runningSince: number | null;
  bombLive: boolean;
  paused: boolean;
};

let clock: Clock | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let onHeartbeat: ((seconds: number) => void) | null = null;

function now() {
  return Date.now();
}

function shouldRun(next: Clock, appActive: boolean) {
  if (next.paused) return false;
  if (next.gameId === 'bomb' && next.bombLive) return true;
  return appActive;
}

function accumulate() {
  if (!clock?.runningSince) return;
  clock.accumulatedMs += now() - clock.runningSince;
  clock.runningSince = null;
}

export function playSeconds() {
  if (!clock) return 0;
  const extra = clock.runningSince ? now() - clock.runningSince : 0;
  return Math.round((clock.accumulatedMs + extra) / 1000);
}

export function startPlayClock(sessionId: string, gameId: string, bombLive: boolean) {
  if (clock?.sessionId === sessionId) {
    clock.bombLive = bombLive;
    syncClock(true);
    return;
  }
  stopPlayClock();
  clock = {
    sessionId,
    gameId,
    accumulatedMs: 0,
    runningSince: null,
    bombLive,
    paused: false,
  };
  syncClock(AppState.currentState === 'active' || Platform.OS === 'web');
  heartbeat = setInterval(() => {
    onHeartbeat?.(playSeconds());
  }, PLAYTIME_HEARTBEAT_MS);
}

export function updatePlayClock(paused: boolean, bombLive: boolean) {
  if (!clock) return;
  clock.paused = paused;
  clock.bombLive = bombLive;
  syncClock(AppState.currentState === 'active' || (Platform.OS === 'web' && document.visibilityState === 'visible'));
}

export function setHeartbeatHandler(handler: ((seconds: number) => void) | null) {
  onHeartbeat = handler;
}

export function stopPlayClock() {
  accumulate();
  const seconds = clock ? Math.round(clock.accumulatedMs / 1000) : 0;
  clock = null;
  if (heartbeat) clearInterval(heartbeat);
  heartbeat = null;
  return seconds;
}

function syncClock(appActive: boolean) {
  if (!clock) return;
  if (shouldRun(clock, appActive)) {
    if (!clock.runningSince) clock.runningSince = now();
    return;
  }
  accumulate();
}

export function bindPlayClockLifecycle() {
  const onChange = (state: string) => {
    syncClock(state === 'active');
    if (state !== 'active') onHeartbeat?.(playSeconds());
  };
  const sub = AppState.addEventListener('change', onChange);
  const onHide = () => {
    syncClock(false);
    onHeartbeat?.(playSeconds());
  };
  const onShow = () => syncClock(true);
  if (Platform.OS === 'web' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') onShow();
      else onHide();
    });
    window.addEventListener('pagehide', onHide);
  }
  return () => {
    sub.remove();
  };
}
