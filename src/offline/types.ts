export type OfflinePackage = 'none' | 'essential' | 'full';

export type OfflineManifestPackage = {
  urls: string[];
  bytes: number;
  files: number;
};

export type OfflineManifest = {
  version: string;
  generatedAt: string;
  packages: {
    shell: OfflineManifestPackage;
    essential: OfflineManifestPackage;
    full: OfflineManifestPackage;
  };
  games: Record<string, OfflineManifestPackage>;
  files: { url: string; bytes: number; kind: string }[];
};

export type OfflineDownloadProgress = {
  completed: number;
  total: number;
  bytes: number;
  totalBytes: number;
};

export type OfflineStatus = {
  supported: boolean;
  nativeBundled: boolean;
  online: boolean;
  version: string | null;
  updateVersion: string | null;
  packageReady: OfflinePackage;
  incomplete: boolean;
  gamesReady: string[];
  gamesTotal: number;
  storageBytes: number | null;
  essentialBytes: number;
  fullBytes: number;
  essentialRemainingBytes: number;
  fullRemainingBytes: number;
  updateRemainingBytes: number;
};
