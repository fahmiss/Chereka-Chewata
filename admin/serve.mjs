import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const project = join(root, '..');
const port = Number(process.env.ADMIN_PORT || 4177);

const FILES = {
  '/': join(root, 'index.html'),
  '/index.html': join(root, 'index.html'),
  '/icon.png': join(project, 'assets/icon.png'),
  '/splash-logo.png': join(project, 'assets/splash-logo.png'),
  '/wordmark.webp': join(project, 'assets/illustrations/wordmark.webp'),
};

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const server = createServer(async (req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = FILES[url];
  if (!file || !normalize(file).startsWith(project)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, {
      'Content-Type': TYPES[extname(file)] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Command center: http://127.0.0.1:${port}`);
});
