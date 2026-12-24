/* Chereka Chewata offline cache. Versioned by /offline-manifest.json. */
const META_CACHE = 'chereka-meta';
const STATE_URL = '/offline-state.json';

let manifestPromise = null;
let downloadAbort = null;

function cacheName(kind, version) {
  return `chereka-${kind}-${version}`;
}

function isHashedAsset(pathname) {
  return (
    pathname.startsWith('/_expo/') ||
    pathname.startsWith('/assets/') ||
    /-[a-f0-9]{8,}\./i.test(pathname)
  );
}

async function readState() {
  const cache = await caches.open(META_CACHE);
  const hit = await cache.match(STATE_URL);
  if (!hit) return { activeVersion: null, packageReady: 'none' };
  try {
    return await hit.json();
  } catch {
    return { activeVersion: null, packageReady: 'none' };
  }
}

async function writeState(next) {
  const cache = await caches.open(META_CACHE);
  await cache.put(
    STATE_URL,
    new Response(JSON.stringify(next), { headers: { 'Content-Type': 'application/json' } }),
  );
}

async function loadManifest(forceNetwork) {
  if (!forceNetwork && manifestPromise) return manifestPromise;
  manifestPromise = (async () => {
    try {
      const response = await fetch('/offline-manifest.json', {
        cache: forceNetwork ? 'no-store' : 'default',
      });
      if (!response.ok) throw new Error('manifest');
      const manifest = await response.json();
      const cache = await caches.open(META_CACHE);
      const current = await cache.match('/offline-manifest.json');
      if (current) {
        const previous = await current.json();
        if (previous.version && previous.version !== manifest.version) {
          await cache.put(
            '/offline-manifest.prev.json',
            new Response(JSON.stringify(previous), { headers: { 'Content-Type': 'application/json' } }),
          );
        }
      }
      await cache.put(
        '/offline-manifest.json',
        new Response(JSON.stringify(manifest), { headers: { 'Content-Type': 'application/json' } }),
      );
      return manifest;
    } catch (error) {
      const cached = await caches.match('/offline-manifest.json');
      if (!cached) throw error;
      return cached.json();
    }
  })();
  try {
    return await manifestPromise;
  } catch (error) {
    manifestPromise = null;
    throw error;
  }
}

async function openVersionCaches(version) {
  if (!version) return [];
  return Promise.all(
    ['shell', 'runtime', 'essential', 'full'].map((kind) => caches.open(cacheName(kind, version))),
  );
}

async function matchAny(request, preferredVersion) {
  const url = typeof request === 'string' ? request : request.url;
  const versions = [];
  if (preferredVersion) versions.push(preferredVersion);
  const state = await readState();
  if (state.activeVersion && !versions.includes(state.activeVersion)) {
    versions.push(state.activeVersion);
  }

  for (const version of versions) {
    const stores = await openVersionCaches(version);
    for (const cache of stores) {
      const hit = await cache.match(url, { ignoreSearch: true });
      if (hit) return hit;
    }
  }

  const keys = await caches.keys();
  for (const key of keys) {
    if (!key.startsWith('chereka-') || key === META_CACHE) continue;
    const cache = await caches.open(key);
    const hit = await cache.match(url, { ignoreSearch: true });
    if (hit) return hit;
  }
  return caches.match(url, { ignoreSearch: true });
}

async function putIn(kind, version, request, response) {
  if (!response || !response.ok) return;
  const cache = await caches.open(cacheName(kind, version));
  await cache.put(request, response.clone());
}

async function precache(urls, kind, version) {
  const cache = await caches.open(cacheName(kind, version));
  for (const url of urls) {
    const existing = (await cache.match(url)) || (await matchAny(url, version));
    if (existing) {
      await cache.put(url, existing.clone());
      continue;
    }
    const response = await fetch(url, { cache: 'default' });
    if (!response.ok) throw new Error(`precache ${url}`);
    await cache.put(url, response);
  }
}

async function cachedUrls(versions) {
  const found = new Set();
  const wanted = (versions || []).filter(Boolean);
  if (wanted.length) {
    for (const version of wanted) {
      const stores = await openVersionCaches(version);
      for (const cache of stores) {
        const requests = await cache.keys();
        for (const request of requests) {
          found.add(new URL(request.url).pathname);
        }
      }
    }
    return found;
  }

  const keys = await caches.keys();
  for (const key of keys) {
    if (!key.startsWith('chereka-')) continue;
    const cache = await caches.open(key);
    const requests = await cache.keys();
    for (const request of requests) {
      found.add(new URL(request.url).pathname);
    }
  }
  return found;
}

function hasCachedUrl(present, url) {
  if (present.has(url)) return true;
  if (url === '/' && present.has('/index.html')) return true;
  if (url === '/index.html' && present.has('/')) return true;
  return false;
}

async function verify(urls, version, present) {
  const available = present || (await cachedUrls(version ? [version] : []));
  return urls.filter((url) => !hasCachedUrl(available, url));
}

async function cachedBytes(manifest, present) {
  const available = present || (await cachedUrls());
  const sizes = new Map((manifest.files || []).map((file) => [file.url, file.bytes]));
  let bytes = 0;
  for (const url of available) {
    bytes += sizes.get(url) || 0;
  }
  return bytes;
}

async function clearStaleCaches() {
  const manifest = await loadManifest(false).catch(() => null);
  const state = await readState();
  const keepVersions = new Set([state.activeVersion, manifest && manifest.version].filter(Boolean));
  const keep = new Set([META_CACHE]);
  for (const version of keepVersions) {
    keep.add(cacheName('shell', version));
    keep.add(cacheName('runtime', version));
    keep.add(cacheName('essential', version));
    keep.add(cacheName('full', version));
  }
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((key) => key.startsWith('chereka-') && !keep.has(key)).map((key) => caches.delete(key)),
  );
}

async function offlineDocument() {
  const state = await readState();
  if (state.activeVersion) {
    const shell = await caches.open(cacheName('shell', state.activeVersion));
    const hit = (await shell.match('/index.html')) || (await shell.match('/'));
    if (hit) return hit;
  }
  return (await matchAny('/index.html')) || (await matchAny('/'));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const manifest = await loadManifest(true);
      await precache(manifest.packages.shell.urls, 'shell', manifest.version);
      const state = await readState();
      if (!state.activeVersion) {
        await writeState({ activeVersion: manifest.version, packageReady: 'none' });
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      await clearStaleCaches();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === '/sw.js') return;

  event.respondWith(
    (async () => {
      if (request.mode === 'navigate') {
        try {
          const fresh = await fetch(request);
          if (fresh.ok) return fresh;
        } catch {
          // Fall through to the last working offline document.
        }
        return (
          (await offlineDocument()) ||
          new Response('Connect once to open Chereka Chewata, then this game can start offline.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        );
      }

      if (url.pathname === '/offline-manifest.json') {
        try {
          const fresh = await fetch(request, { cache: 'no-store' });
          if (fresh.ok) {
            const cache = await caches.open(META_CACHE);
            await cache.put('/offline-manifest.json', fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await caches.match('/offline-manifest.json');
          if (cached) return cached;
          throw new Error('manifest-missing');
        }
      }

      const manifest = await loadManifest(false).catch(() => null);
      const preferred = manifest?.version;
      const cached = await matchAny(request, preferred);

      if (cached && isHashedAsset(url.pathname)) {
        return cached;
      }

      try {
        const fresh = await fetch(request);
        if (manifest && fresh.ok) {
          const kind = manifest.packages.shell.urls.includes(url.pathname) ? 'shell' : 'runtime';
          await putIn(kind, manifest.version, request, fresh);
        }
        return fresh;
      } catch (error) {
        if (cached) return cached;
        throw error;
      }
    })(),
  );
});

async function downloadUrls(urls, version, kind, port) {
  downloadAbort = new AbortController();
  const total = urls.length;
  let completed = 0;
  let bytes = 0;
  const sizes = {};
  try {
    const manifest = await loadManifest(false);
    for (const file of manifest.files) sizes[file.url] = file.bytes;
  } catch {
    // Progress can still count files if sizes are unavailable.
  }
  const totalBytes = urls.reduce((sum, url) => sum + (sizes[url] || 0), 0);

  for (const url of urls) {
    if (downloadAbort.signal.aborted) {
      port.postMessage({ type: 'CANCELLED', completed, total, bytes, totalBytes });
      return false;
    }
    const existing = await matchAny(url, version);
    if (existing) {
      await putIn(kind, version, url, existing);
      completed += 1;
      bytes += sizes[url] || 0;
      port.postMessage({ type: 'PROGRESS', completed, total, bytes, totalBytes, url });
      continue;
    }
    const response = await fetch(url, { cache: 'default', signal: downloadAbort.signal });
    if (!response.ok) throw new Error(`download ${url}`);
    await putIn(kind, version, url, response);
    completed += 1;
    bytes += sizes[url] || 0;
    port.postMessage({ type: 'PROGRESS', completed, total, bytes, totalBytes, url });
  }
  return true;
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  const port = event.ports && event.ports[0];
  const reply = (payload) => {
    if (port) port.postMessage(payload);
    else if (event.source) event.source.postMessage(payload);
  };

  event.waitUntil(
    (async () => {
      try {
        if (data.type === 'CANCEL') {
          downloadAbort?.abort();
          reply({ type: 'CANCELLED' });
          return;
        }

        const forceNetwork = data.type === 'CHECK_UPDATE' || data.type === 'DOWNLOAD';
        const manifest = await loadManifest(forceNetwork);
        const state = await readState();

        if (data.type === 'GET_STATUS' || data.type === 'CHECK_UPDATE') {
          let playable = manifest;
          if (state.activeVersion && state.activeVersion !== manifest.version) {
            const previous = await caches.match('/offline-manifest.prev.json');
            if (previous) playable = await previous.json();
          }
          const present = await cachedUrls([playable.version, manifest.version, state.activeVersion]);
          const essentialMissing = await verify(playable.packages.essential.urls, playable.version, present);
          const fullMissing = await verify(playable.packages.full.urls, playable.version, present);
          const games = {};
          for (const [gameId, pack] of Object.entries(playable.games)) {
            games[gameId] = (await verify(pack.urls, playable.version, present)).length === 0;
          }
          reply({
            type: 'STATUS',
            version: manifest.version,
            activeVersion: state.activeVersion,
            packages: manifest.packages,
            games,
            present: [...present],
            cachedBytes: await cachedBytes(manifest, present),
            essentialReady: essentialMissing.length === 0 && playable.version === manifest.version,
            fullReady: fullMissing.length === 0 && playable.version === manifest.version,
            essentialMissing,
            fullMissing,
            updateAvailable: !!state.activeVersion && state.activeVersion !== manifest.version,
            playableVersion: playable.version,
            playableEssentialReady: essentialMissing.length === 0,
            playableFullReady: fullMissing.length === 0,
          });
          return;
        }

        if (data.type === 'DOWNLOAD') {
          const pack = data.pack === 'full' ? manifest.packages.full : manifest.packages.essential;
          const kind = data.pack === 'full' ? 'full' : 'essential';
          const ok = await downloadUrls(pack.urls, manifest.version, kind, {
            postMessage: reply,
          });
          if (!ok) return;
          const missing = await verify(pack.urls, manifest.version, await cachedUrls([manifest.version]));
          if (missing.length) {
            reply({ type: 'ERROR', code: 'incomplete', missing });
            return;
          }
          await writeState({
            activeVersion: manifest.version,
            packageReady: data.pack === 'full' ? 'full' : 'essential',
          });
          reply({ type: 'DONE', pack: data.pack, version: manifest.version });
          return;
        }

        if (data.type === 'REMOVE_OPTIONAL') {
          const keep = new Set(manifest.packages.essential.urls);
          keep.add('/');
          keep.add('/index.html');
          keep.add('/offline-manifest.json');
          const keys = await caches.keys();
          for (const key of keys) {
            if (!key.startsWith('chereka-') || key === META_CACHE) continue;
            const cache = await caches.open(key);
            const requests = await cache.keys();
            for (const request of requests) {
              const pathname = new URL(request.url).pathname;
              if (!keep.has(pathname)) {
                await cache.delete(request);
              }
            }
          }
          await writeState({
            activeVersion: state.activeVersion || manifest.version,
            packageReady: state.packageReady === 'full' ? 'essential' : state.packageReady,
          });
          reply({ type: 'REMOVED' });
          return;
        }

        if (data.type === 'CLEAR_OLD') {
          const keepVersion = state.activeVersion || manifest.version;
          const keep = new Set([
            META_CACHE,
            cacheName('shell', keepVersion),
            cacheName('runtime', keepVersion),
            cacheName('essential', keepVersion),
            cacheName('full', keepVersion),
          ]);
          const keys = await caches.keys();
          await Promise.all(
            keys.filter((key) => key.startsWith('chereka-') && !keep.has(key)).map((key) => caches.delete(key)),
          );
          reply({ type: 'CLEARED' });
          return;
        }

        reply({ type: 'ERROR', code: 'unknown' });
      } catch (error) {
        const aborted = error && error.name === 'AbortError';
        reply({
          type: aborted ? 'CANCELLED' : 'ERROR',
          code: aborted ? 'cancelled' : error && error.name === 'QuotaExceededError' ? 'quota' : 'failed',
          message: String(error && error.message ? error.message : error),
        });
      }
    })(),
  );
});
