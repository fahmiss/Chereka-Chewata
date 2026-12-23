import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '../storage/keys';
import { QUEUE_MAX_BYTES, QUEUE_MAX_ITEMS } from './config';
import type { QueueItem } from './types';

let memory: QueueItem[] = [];
let loaded = false;

function bytesOf(items: QueueItem[]) {
  return JSON.stringify(items).length;
}

function trim(items: QueueItem[]) {
  let next = items.slice(-QUEUE_MAX_ITEMS);
  while (next.length > 1 && bytesOf(next) > QUEUE_MAX_BYTES) {
    const dropIndex = next.findIndex((item) => {
      const kind = item.payload.kind;
      return kind === 'event' || kind === 'gameplay' || kind === 'app_session' || kind === 'error';
    });
    next.splice(dropIndex >= 0 ? dropIndex : 0, 1);
  }
  return next;
}

export async function loadQueue(): Promise<QueueItem[]> {
  if (loaded) return memory;
  try {
    const raw = await AsyncStorage.getItem(storageKeys.analyticsQueue);
    memory = raw ? (JSON.parse(raw) as QueueItem[]) : [];
    if (!Array.isArray(memory)) memory = [];
  } catch {
    memory = [];
  }
  loaded = true;
  return memory;
}

async function persist() {
  memory = trim(memory);
  await AsyncStorage.setItem(storageKeys.analyticsQueue, JSON.stringify(memory));
}

function queueId(payload: Record<string, unknown>) {
  return String(
    payload.submission_id ?? payload.event_id ?? payload.session_id ?? `${Date.now()}-${Math.random()}`,
  );
}

export async function enqueue(payload: Record<string, unknown>) {
  await loadQueue();
  const id = queueId(payload);
  if (memory.some((item) => item.id === id)) return;
  memory.push({
    id,
    createdAt: new Date().toISOString(),
    payload,
  });
  await persist();
}

export async function hasQueuedId(id: string) {
  await loadQueue();
  return memory.some((item) => item.id === id);
}

export async function peekBatch(limit = 20) {
  await loadQueue();
  return memory.slice(0, limit);
}

export async function dropIds(ids: string[]) {
  await loadQueue();
  const remove = new Set(ids);
  memory = memory.filter((item) => !remove.has(item.id));
  await persist();
}

export async function dropAnalyticsOnly() {
  await loadQueue();
  memory = memory.filter((item) => {
    const kind = item.payload.kind;
    return kind === 'feedback' || kind === 'report' || kind === 'rating';
  });
  await persist();
}

export async function clearQueue() {
  memory = [];
  loaded = true;
  await AsyncStorage.removeItem(storageKeys.analyticsQueue);
}

export async function queueSize() {
  await loadQueue();
  return memory.length;
}
