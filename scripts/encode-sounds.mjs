/**
 * Encode normalized WAV cues to AAC, except the looping Bomb fuse.
 * WAV remains the generator output; the app ships the smaller playback files.
 *
 *   node scripts/encode-sounds.mjs
 */
import { readdirSync, unlinkSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sounds = resolve(root, 'assets/sounds');

for (const name of readdirSync(sounds).filter((file) => file.endsWith('.wav')).sort()) {
  if (name === 'bomb-fuse.wav') continue;
  const input = resolve(sounds, name);
  const output = resolve(sounds, name.replace(/\.wav$/, '.m4a'));
  const bitrate = name.startsWith('signature-') ? '192k' : '160k';
  const result = spawnSync(
    'ffmpeg',
    ['-y', '-i', input, '-c:a', 'aac', '-b:a', bitrate, '-movflags', '+faststart', output],
    { stdio: 'inherit' },
  );
  if (result.status !== 0) {
    throw new Error(`ffmpeg failed for ${name}`);
  }
  unlinkSync(input);
  console.log(`encoded ${name} → ${name.replace(/\.wav$/, '.m4a')}`);
}
