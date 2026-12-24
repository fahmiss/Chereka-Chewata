import type { GameId } from '../domain/games';
import type { OfflineDownloadProgress, OfflinePackage, OfflineStatus } from './types';

const NATIVE_STATUS: OfflineStatus = {
  supported: false,
  nativeBundled: true,
  online: true,
  version: null,
  updateVersion: null,
  packageReady: 'full',
  incomplete: false,
  gamesReady: [],
  gamesTotal: 14,
  storageBytes: null,
  essentialBytes: 0,
  fullBytes: 0,
  essentialRemainingBytes: 0,
  fullRemainingBytes: 0,
  updateRemainingBytes: 0,
};

export function isOfflineSupported() {
  return false;
}

export async function registerOfflineWorker() {
  return null;
}

export async function readOfflineStatus(_options?: { checkUpdate?: boolean }): Promise<OfflineStatus> {
  return NATIVE_STATUS;
}

export async function isGameAvailableOffline(_gameId: GameId | string) {
  return true;
}

export async function downloadOfflinePackage(
  _pack: Exclude<OfflinePackage, 'none'>,
  _onProgress: (progress: OfflineDownloadProgress) => void,
) {
  return;
}

export function cancelOfflineDownload() {}

export async function removeOptionalOfflineFiles() {}

export async function applyOfflineUpdate(
  _pack: Exclude<OfflinePackage, 'none'>,
  _onProgress: (progress: OfflineDownloadProgress) => void,
) {
  return;
}

export async function probeOnline() {
  return true;
}
