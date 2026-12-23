import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeOfflineManifest } from './offline-packages.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(root, 'dist');

const manifest = await writeOfflineManifest(distDir);
const essentialMb = (manifest.packages.essential.bytes / 1024 / 1024).toFixed(2);
const fullMb = (manifest.packages.full.bytes / 1024 / 1024).toFixed(2);
console.log(
  `Offline manifest ${manifest.version}: Essential ${essentialMb} MB · Full ${fullMb} MB · ${manifest.packages.full.files} files`,
);
