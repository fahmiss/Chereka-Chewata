import type { GameId } from '../domain/games';
import type {
  OfflineDownloadProgress,
  OfflineManifest,
  OfflinePackage,
  OfflineStatus,
} from './types';

const STATE_KEY = 'chereka.offline.v1';

type StoredState = {
  packageReady: OfflinePackage;
  version: string | null;
  incomplete: boolean;
};

type WorkerStatus = {
  version: string;
  activeVersion: string | null;
  packages: OfflineManifest['packages'];
  games: Record<string, boolean>;
  present: string[];
  cachedBytes: number;
  essentialReady: boolean;
  fullReady: boolean;
  essentialMissing: string[];
  fullMissing: string[];
  updateAvailable: boolean;
  playableEssentialReady?: boolean;
  playableFullReady?: boolean;
};

let registration: ServiceWorkerRegistration | null = null;
let activeDownload: MessageChannel | null = null;

function readState(): StoredState {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return { packageReady: 'none', version: null, incomplete: false };
    return { packageReady: 'none', version: null, incomplete: false, ...JSON.parse(raw) };
  } catch {
    return { packageReady: 'none', version: null, incomplete: false };
  }
}

function writeState(next: StoredState) {
  localStorage.setItem(STATE_KEY, JSON.stringify(next));
}

export function isOfflineSupported() {
  return typeof window !== 'undefined' && 'serviceWorker' in navigator && 'caches' in window;
}

function wait(ms: number) {
  return new Promise<never>((_, reject) => {
    window.setTimeout(() => reject(new Error('offline-timeout')), ms);
  });
}

async function worker() {
  if (!isOfflineSupported()) return null;
  try {
    registration =
      registration ?? (await Promise.race([navigator.serviceWorker.register('/sw.js'), wait(4000)]));
    await Promise.race([navigator.serviceWorker.ready, wait(4000)]);
    return navigator.serviceWorker.controller ?? registration.active;
  } catch {
    return null;
  }
}

function ask<T>(message: object, timeoutMs = 30000): Promise<T> {
  return worker().then(
    (sw) =>
      new Promise<T>((resolve, reject) => {
        if (!sw) {
          reject(new Error('offline-unsupported'));
          return;
        }
        const channel = new MessageChannel();
        const timer = window.setTimeout(() => reject(new Error('offline-timeout')), timeoutMs);
        channel.port1.onmessage = (event) => {
          window.clearTimeout(timer);
          resolve(event.data as T);
        };
        sw.postMessage(message, [channel.port2]);
      }),
  );
}

async function loadManifest(): Promise<OfflineManifest | null> {
  try {
    const response = await fetch('/offline-manifest.json', { cache: 'no-store' });
    if (response.ok) {
      const type = response.headers.get('content-type') || '';
      if (type.includes('json')) return response.json();
    }
  } catch {
    // Fall through to the cached copy.
  }
  try {
    const cached = await caches.match('/offline-manifest.json');
    if (cached) return cached.json();
  } catch {
    return null;
  }
  return null;
}

function remainingBytes(manifest: OfflineManifest, urls: string[], present: Set<string>) {
  const sizes = new Map(manifest.files.map((file) => [file.url, file.bytes]));
  const seen = new Set<string>();
  return urls.reduce((sum, url) => {
    if (seen.has(url) || present.has(url)) return sum;
    seen.add(url);
    return sum + (sizes.get(url) ?? 0);
  }, 0);
}

export async function registerOfflineWorker() {
  await worker();
  return registration;
}

export async function probeOnline() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const response = await fetch(`/offline-manifest.json?probe=${Date.now()}`, {
      cache: 'no-store',
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    return response.ok;
  } catch {
    return false;
  }
}

async function loadCachedManifest(): Promise<OfflineManifest | null> {
  try {
    const cached = await caches.match('/offline-manifest.json');
    if (cached) return cached.json();
  } catch {
    // Fall through to a normal fetch, which the worker can still answer offline.
  }
  return loadManifest();
}

async function presentPathnames(): Promise<Set<string>> {
  const found = new Set<string>();
  if (typeof caches === 'undefined') return found;
  const keys = await caches.keys();
  await Promise.all(
    keys
      .filter((key) => key.startsWith('chereka-'))
      .map(async (key) => {
        const cache = await caches.open(key);
        const requests = await cache.keys();
        for (const request of requests) {
          found.add(new URL(request.url).pathname);
        }
      }),
  );
  return found;
}

function hasCachedUrl(present: Set<string>, url: string) {
  if (present.has(url)) return true;
  if (url === '/' && present.has('/index.html')) return true;
  if (url === '/index.html' && present.has('/')) return true;
  return false;
}

function urlsReady(urls: string[], present: Set<string>) {
  return urls.every((url) => hasCachedUrl(present, url));
}

async function gameReadyOffline(gameId: string) {
  const stored = readState();
  const manifest = await loadCachedManifest();
  if (!manifest) {
    return stored.packageReady === 'essential' || stored.packageReady === 'full';
  }

  const present = await presentPathnames();
  const gameUrls = manifest.games[gameId]?.urls;
  if (gameUrls?.length) return urlsReady(gameUrls, present);

  if (stored.packageReady === 'full') return urlsReady(manifest.packages.full.urls, present);
  if (stored.packageReady === 'essential') return urlsReady(manifest.packages.essential.urls, present);
  return false;
}

export async function readOfflineStatus(options?: { checkUpdate?: boolean }): Promise<OfflineStatus> {
  const online = await probeOnline();
  const manifest = await loadManifest();
  const stored = readState();
  if (!isOfflineSupported() || !manifest) {
    return {
      supported: isOfflineSupported(),
      nativeBundled: false,
      online,
      version: stored.version,
      updateVersion: null,
      packageReady: stored.packageReady,
      incomplete: stored.incomplete,
      gamesReady: [],
      gamesTotal: 14,
      storageBytes: null,
      essentialBytes: manifest?.packages.essential.bytes ?? 0,
      fullBytes: manifest?.packages.full.bytes ?? 0,
      essentialRemainingBytes: manifest?.packages.essential.bytes ?? 0,
      fullRemainingBytes: manifest?.packages.full.bytes ?? 0,
      updateRemainingBytes: 0,
    };
  }

  let workerStatus: WorkerStatus | null = null;
  try {
    const reply = await ask<{ type: string } & WorkerStatus>({
      type: online && options?.checkUpdate ? 'CHECK_UPDATE' : 'GET_STATUS',
    });
    if (reply.type === 'STATUS') workerStatus = reply;
  } catch {
    workerStatus = null;
  }

  const present = new Set(workerStatus?.present ?? []);
  const gamesReady = Object.entries(workerStatus?.games ?? {})
    .filter(([, ready]) => ready)
    .map(([gameId]) => gameId);
  const playableFull = workerStatus?.playableFullReady ?? workerStatus?.fullReady;
  const playableEssential = workerStatus?.playableEssentialReady ?? workerStatus?.essentialReady;
  const packageReady: OfflinePackage = workerStatus?.fullReady
    ? 'full'
    : workerStatus?.essentialReady
      ? 'essential'
      : playableFull
        ? 'full'
        : playableEssential
          ? 'essential'
          : 'none';

  if (workerStatus) {
    writeState({
      packageReady,
      version: workerStatus.activeVersion ?? workerStatus.version,
      incomplete: stored.incomplete && packageReady === 'none',
    });
  }

  const activeVersion = workerStatus?.activeVersion ?? stored.version;
  const updateAvailable = !!activeVersion && !!manifest.version && activeVersion !== manifest.version;
  const hadPackage = stored.packageReady === 'full' || stored.packageReady === 'essential' || packageReady !== 'none';
  const currentPack =
    stored.packageReady === 'full' || packageReady === 'full'
      ? manifest.packages.full.urls
      : stored.packageReady === 'essential' || packageReady === 'essential'
        ? manifest.packages.essential.urls
        : manifest.packages.shell.urls;

  return {
    supported: true,
    nativeBundled: false,
    online,
    version: activeVersion,
    updateVersion: updateAvailable && hadPackage ? manifest.version : null,
    packageReady,
    incomplete: stored.incomplete && packageReady === 'none',
    gamesReady,
    gamesTotal: Object.keys(manifest.games).length || 14,
    storageBytes: workerStatus?.cachedBytes ?? null,
    essentialBytes: manifest.packages.essential.bytes,
    fullBytes: manifest.packages.full.bytes,
    essentialRemainingBytes: remainingBytes(manifest, manifest.packages.essential.urls, present),
    fullRemainingBytes: remainingBytes(manifest, manifest.packages.full.urls, present),
    updateRemainingBytes: updateAvailable ? remainingBytes(manifest, currentPack, present) : 0,
  };
}

export async function isGameAvailableOffline(gameId: GameId | string) {
  // Online play does not need a download, so Play and Start must not wait on
  // the Settings inventory of every cached file.
  if (typeof navigator === 'undefined' || navigator.onLine !== false) return true;
  if (!isOfflineSupported()) return false;
  return gameReadyOffline(String(gameId));
}

function listenDownload(
  pack: Exclude<OfflinePackage, 'none'>,
  onProgress: (progress: OfflineDownloadProgress) => void,
) {
  return worker().then(
    (sw) =>
      new Promise<void>((resolve, reject) => {
        if (!sw) {
          reject(new Error('offline-unsupported'));
          return;
        }
        const channel = new MessageChannel();
        activeDownload = channel;
        channel.port1.onmessage = (event) => {
          const data = event.data || {};
          if (data.type === 'PROGRESS') {
            onProgress({
              completed: data.completed,
              total: data.total,
              bytes: data.bytes,
              totalBytes: data.totalBytes,
            });
            return;
          }
          activeDownload = null;
          if (data.type === 'DONE') {
            writeState({ packageReady: pack, version: data.version, incomplete: false });
            resolve();
            return;
          }
          if (data.type === 'CANCELLED') {
            writeState({ ...readState(), incomplete: true });
            reject(new Error('cancelled'));
            return;
          }
          writeState({ ...readState(), incomplete: true });
          reject(new Error(data.code || 'failed'));
        };
        sw.postMessage({ type: 'DOWNLOAD', pack }, [channel.port2]);
      }),
  );
}

export async function downloadOfflinePackage(
  pack: Exclude<OfflinePackage, 'none'>,
  onProgress: (progress: OfflineDownloadProgress) => void,
) {
  if (navigator.storage?.persist) {
    try {
      await navigator.storage.persist();
    } catch {
      // Persistence is best-effort.
    }
  }
  writeState({ ...readState(), incomplete: true });
  await listenDownload(pack, onProgress);
}

export function cancelOfflineDownload() {
  void worker().then((sw) => sw?.postMessage({ type: 'CANCEL' }));
  activeDownload = null;
}

export async function removeOptionalOfflineFiles() {
  await ask({ type: 'REMOVE_OPTIONAL' });
  const stored = readState();
  writeState({
    packageReady: stored.packageReady === 'full' ? 'essential' : stored.packageReady,
    version: stored.version,
    incomplete: false,
  });
}

export async function applyOfflineUpdate(
  pack: Exclude<OfflinePackage, 'none'>,
  onProgress: (progress: OfflineDownloadProgress) => void,
) {
  await downloadOfflinePackage(pack, onProgress);
  await ask({ type: 'CLEAR_OLD' });
}
