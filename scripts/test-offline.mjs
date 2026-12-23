/** Manifest, package, and cache-accounting checks for hybrid offline play. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeOfflineManifest } from './offline-packages.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = resolve(root, 'dist');

assert.ok(existsSync(distDir), 'Export the web app before running offline tests');

const manifest = await writeOfflineManifest(distDir);
const files = new Map(manifest.files.map((file) => [file.url, file]));

function unique(urls) {
  assert.equal(new Set(urls).size, urls.length, 'Package URLs must be unique');
}

function bytesOf(urls) {
  return urls.reduce((sum, url) => sum + (files.get(url)?.bytes ?? 0), 0);
}

function remaining(urls, present) {
  const seen = new Set();
  return urls.reduce((sum, url) => {
    if (seen.has(url) || present.has(url)) return sum;
    seen.add(url);
    return sum + (files.get(url)?.bytes ?? 0);
  }, 0);
}

assert.equal(Object.keys(manifest.games).length, 14, 'All 14 games must be listed');
unique(manifest.packages.shell.urls);
unique(manifest.packages.essential.urls);
unique(manifest.packages.full.urls);

for (const url of manifest.packages.shell.urls) {
  assert.ok(manifest.packages.essential.urls.includes(url), `Essential must include shell ${url}`);
}
for (const url of manifest.packages.essential.urls) {
  assert.ok(manifest.packages.full.urls.includes(url), `Full must include essential ${url}`);
}

assert.equal(manifest.packages.shell.bytes, bytesOf(manifest.packages.shell.urls.filter((url) => url !== '/')));
assert.equal(manifest.packages.essential.bytes, bytesOf(manifest.packages.essential.urls.filter((url) => url !== '/')));
assert.equal(manifest.packages.full.bytes, bytesOf(manifest.packages.full.urls.filter((url) => url !== '/')));
assert.ok(manifest.packages.essential.bytes < manifest.packages.full.bytes, 'Full must be larger than Essential');
assert.ok(manifest.packages.shell.bytes < manifest.packages.essential.bytes, 'Essential must be larger than the shell');

const sessionChunks = manifest.files.filter((file) => file.kind === 'session');
assert.equal(sessionChunks.length, 14, 'Each game should export one session chunk');
for (const chunk of sessionChunks) {
  assert.ok(manifest.packages.essential.urls.includes(chunk.url), `Essential missing ${chunk.url}`);
}

const fonts = manifest.files.filter((file) => file.kind === 'font');
assert.ok(fonts.some((file) => file.url.includes('NotoSansEthiopic')), 'Amharic fonts must be essential');
for (const font of fonts) {
  assert.ok(manifest.packages.essential.urls.includes(font.url), `Essential missing font ${font.url}`);
}

const illustrations = manifest.files.filter((file) => file.kind === 'illustration');
assert.ok(illustrations.length > 0, 'Illustrations should be classified for the Full package');
for (const image of illustrations) {
  assert.ok(!manifest.packages.essential.urls.includes(image.url), `Essential should not require ${image.url}`);
  assert.ok(manifest.packages.full.urls.includes(image.url), `Full missing ${image.url}`);
}

const signatures = manifest.files.filter((file) => file.kind === 'optional-audio');
assert.ok(signatures.length > 0, 'Signature audio should be optional');
for (const sound of signatures) {
  assert.ok(!manifest.packages.essential.urls.includes(sound.url), `Essential should not require ${sound.url}`);
  assert.ok(manifest.packages.full.urls.includes(sound.url), `Full missing ${sound.url}`);
}

const gameplayAudio = manifest.files.filter((file) => file.kind === 'audio');
assert.ok(gameplayAudio.length > 0, 'Gameplay audio should be essential');
for (const sound of gameplayAudio) {
  assert.ok(manifest.packages.essential.urls.includes(sound.url), `Essential missing ${sound.url}`);
}

assert.ok(
  manifest.packages.essential.urls.some((url) => url.includes('too-hot')),
  'Bomb too-hot art must be in Essential',
);
assert.ok(
  manifest.packages.essential.urls.some((url) => url.includes('wordmark')),
  'Wordmark must be in Essential',
);

for (const [gameId, pack] of Object.entries(manifest.games)) {
  unique(pack.urls);
  assert.ok(pack.urls.some((url) => url.includes('SessionView-')), `${gameId} needs its session chunk`);
  for (const url of pack.urls) {
    assert.ok(manifest.packages.essential.urls.includes(url), `${gameId} requires non-essential ${url}`);
  }
}

const already = new Set(manifest.packages.shell.urls);
const essentialRemaining = remaining(manifest.packages.essential.urls, already);
const fullRemaining = remaining(manifest.packages.full.urls, already);
assert.ok(essentialRemaining < manifest.packages.essential.bytes, 'Already cached shell bytes must not be recounted');
assert.equal(
  remaining(manifest.packages.full.urls, new Set(manifest.packages.essential.urls)),
  manifest.packages.full.bytes - manifest.packages.essential.bytes,
  'Upgrading Essential to Full must only count missing assets',
);
assert.ok(fullRemaining > essentialRemaining, 'Full remaining download should exceed Essential remaining');

const written = JSON.parse(readFileSync(resolve(distDir, 'offline-manifest.json'), 'utf8'));
assert.equal(written.version, manifest.version);
assert.equal(written.packages.essential.bytes, manifest.packages.essential.bytes);

console.log(
  `offline ok · ${manifest.version} · Essential ${(manifest.packages.essential.bytes / 1024 / 1024).toFixed(2)} MB · Full ${(manifest.packages.full.bytes / 1024 / 1024).toFixed(2)} MB`,
);
