import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const GAME_CHUNKS = {
  BombSessionView: 'bomb',
  EwnetWeysSaksSessionView: 'ewnet_weys_saks',
  GimbarSessionView: 'gimbar',
  ImpostorSessionView: 'impostor',
  InsiderSessionView: 'insider',
  LiarSessionView: 'whos_the_liar',
  ManNegnSessionView: 'man_negn',
  MesobSessionView: 'mesob',
  MizanSessionView: 'mizan',
  MostLikelySessionView: 'most_likely',
  QuizSessionView: 'quiz',
  TabooSessionView: 'taboo',
  WinkKillerSessionView: 'wink_killer',
  WouldRatherSessionView: 'would_you_rather',
};

const GAME_AUDIO = {
  impostor: ['secret-reveal'],
  whos_the_liar: ['secret-reveal', 'verdict-sting', 'result-win', 'result-loss'],
  taboo: ['taboo-warning', 'taboo-last-three', 'taboo-time-up', 'taboo-correct', 'taboo-violation'],
  most_likely: ['most-likely-count', 'most-likely-point'],
  would_you_rather: [],
  bomb: ['bomb-fuse', 'bomb-explosion'],
  quiz: ['quiz-correct', 'quiz-incorrect'],
  gimbar: ['taboo-correct', 'gimbar-pass', 'most-likely-count', 'most-likely-point', 'taboo-last-three', 'taboo-time-up'],
  mesob: ['taboo-correct', 'taboo-last-three', 'taboo-time-up', 'result-win'],
  mizan: ['mizan-reveal', 'result-win'],
  wink_killer: ['verdict-sting', 'result-win', 'result-loss'],
  insider: ['taboo-last-three', 'taboo-time-up', 'verdict-sting', 'result-win', 'result-loss'],
  ewnet_weys_saks: [],
  man_negn: [],
};

function toUrl(relativePath) {
  return `/${relativePath.split(path.sep).join('/')}`;
}

async function walk(dir, root = dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full, root)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function classify(url) {
  const lower = url.toLowerCase();
  if (lower === '/sw.js' || lower === '/offline-manifest.json' || lower.endsWith('.map')) return 'meta';
  if (lower.endsWith('.js')) {
    if (lower.includes('sessionview-')) return 'session';
    return 'shell';
  }
  if (lower.endsWith('.ttf') || lower.endsWith('.otf') || lower.endsWith('.woff2')) return 'font';
  if (lower.endsWith('.wav') || lower.endsWith('.mp3') || lower.endsWith('.m4a')) {
    return lower.includes('signature-') ? 'optional-audio' : 'audio';
  }
  if (
    lower.includes('/illustrations/') ||
    lower.endsWith('.jpg') ||
    lower.endsWith('.jpeg') ||
    lower.endsWith('.webp') ||
    lower.includes('wordmark')
  ) {
    if (lower.includes('wordmark') || lower.includes('too-hot') || lower.includes('tikus-dinich-too-hot')) {
      return 'essential-image';
    }
    return 'illustration';
  }
  if (lower.includes('splash-logo')) return 'shell';
  return 'shell';
}

function gameIdForChunk(url) {
  const match = url.match(/\/([A-Za-z]+SessionView)-/);
  return match ? GAME_CHUNKS[match[1]] ?? null : null;
}

function audioMatches(url, tokens) {
  return tokens.some((token) => url.includes(`/sounds/${token}.`) || url.includes(`/sounds/${token}-`));
}

export async function buildOfflineManifest(distDir) {
  const files = await walk(distDir);
  const records = [];
  for (const file of files) {
    const relative = path.relative(distDir, file);
    const url = toUrl(relative);
    const info = await stat(file);
    const kind = classify(url);
    if (kind === 'meta') continue;
    records.push({
      url,
      bytes: info.size,
      kind,
    });
  }

  records.sort((a, b) => a.url.localeCompare(b.url));

  const shell = records.filter((file) => file.kind === 'shell' || file.kind === 'font' || file.url === '/' || file.url === '/index.html');
  const essentialExtra = records.filter(
    (file) => file.kind === 'session' || file.kind === 'audio' || file.kind === 'essential-image',
  );
  const fullExtra = records.filter((file) => file.kind === 'illustration' || file.kind === 'optional-audio');

  const unique = (list) => {
    const seen = new Set();
    const urls = [];
    let bytes = 0;
    for (const file of list) {
      if (seen.has(file.url)) continue;
      seen.add(file.url);
      urls.push(file.url);
      bytes += file.bytes;
    }
    return { urls, bytes, files: urls.length };
  };

  // `/` is the SPA document; include it with index.html without double-counting bytes.
  const index = records.find((file) => file.url === '/index.html');
  const shellFiles = [...shell];
  if (index && !shellFiles.some((file) => file.url === '/')) {
    shellFiles.unshift({ url: '/', bytes: 0, kind: 'shell' });
  }

  const essentialFiles = [...shellFiles, ...essentialExtra];
  const fullFiles = [...essentialFiles, ...fullExtra];

  const games = {};
  for (const [chunk, gameId] of Object.entries(GAME_CHUNKS)) {
    const chunkFile = records.find((file) => file.url.includes(`/${chunk}-`) && file.url.endsWith('.js'));
    const audio = records.filter((file) => file.kind === 'audio' && audioMatches(file.url, GAME_AUDIO[gameId] ?? []));
    const pack = unique([
      ...shellFiles,
      ...(chunkFile ? [chunkFile] : []),
      ...audio,
      ...records.filter((file) => file.kind === 'essential-image' && gameId === 'bomb'),
    ]);
    games[gameId] = pack;
  }

  const hash = createHash('sha256');
  for (const file of records) {
    hash.update(`${file.url}:${file.bytes}\n`);
  }

  return {
    version: hash.digest('hex').slice(0, 16),
    generatedAt: new Date().toISOString(),
    packages: {
      shell: unique(shellFiles),
      essential: unique(essentialFiles),
      full: unique(fullFiles),
    },
    games,
    files: records,
  };
}

export async function writeOfflineManifest(distDir, outfile = path.join(distDir, 'offline-manifest.json')) {
  const manifest = await buildOfflineManifest(distDir);
  const { writeFile } = await import('node:fs/promises');
  await writeFile(outfile, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}
