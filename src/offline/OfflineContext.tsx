import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import {
  applyOfflineUpdate,
  cancelOfflineDownload,
  downloadOfflinePackage,
  isGameAvailableOffline,
  readOfflineStatus,
  registerOfflineWorker,
  removeOptionalOfflineFiles,
} from './client';
import type { OfflineDownloadProgress, OfflinePackage, OfflineStatus } from './types';
import { track } from '../analytics/client';

type OfflineContextValue = {
  status: OfflineStatus | null;
  progress: OfflineDownloadProgress | null;
  downloading: Exclude<OfflinePackage, 'none'> | null;
  error: string | null;
  lastPack: Exclude<OfflinePackage, 'none'> | null;
  refresh: (options?: { checkUpdate?: boolean }) => Promise<void>;
  download: (pack: Exclude<OfflinePackage, 'none'>) => Promise<void>;
  cancel: () => void;
  removeOptional: () => Promise<void>;
  applyUpdate: () => Promise<void>;
  canPlay: (gameId: string) => Promise<boolean>;
};

const OfflineContext = createContext<OfflineContextValue | null>(null);

export function OfflineProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<OfflineStatus | null>(null);
  const [progress, setProgress] = useState<OfflineDownloadProgress | null>(null);
  const [downloading, setDownloading] = useState<Exclude<OfflinePackage, 'none'> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastPack, setLastPack] = useState<Exclude<OfflinePackage, 'none'> | null>(null);

  const refresh = useCallback(async (options?: { checkUpdate?: boolean }) => {
    const next = await readOfflineStatus(options);
    setStatus(next);
  }, []);

  useEffect(() => {
    void registerOfflineWorker().finally(() => {
      void refresh();
    });
    if (Platform.OS !== 'web') return;
    const onConnectivity = () => {
      const online = navigator.onLine;
      setStatus((current) => (current ? { ...current, online } : current));
    };
    window.addEventListener('online', onConnectivity);
    window.addEventListener('offline', onConnectivity);
    return () => {
      window.removeEventListener('online', onConnectivity);
      window.removeEventListener('offline', onConnectivity);
    };
  }, [refresh]);

  const download = useCallback(
    async (pack: Exclude<OfflinePackage, 'none'>) => {
      setError(null);
      setLastPack(pack);
      setDownloading(pack);
      setProgress({ completed: 0, total: 0, bytes: 0, totalBytes: 0 });
      void track('offline_download_start', { pack });
      try {
        await downloadOfflinePackage(pack, setProgress);
        void track('offline_download_complete', { pack });
        await refresh();
      } catch (caught) {
        const code = caught instanceof Error ? caught.message : 'failed';
        void track(code === 'cancelled' ? 'offline_download_cancel' : 'offline_download_fail', { pack, code });
        setError(code);
        await refresh();
        throw caught;
      } finally {
        setDownloading(null);
      }
    },
    [refresh],
  );

  const value = useMemo<OfflineContextValue>(
    () => ({
      status,
      progress,
      downloading,
      error,
      lastPack,
      refresh,
      download,
      cancel: () => {
        cancelOfflineDownload();
        void track('offline_download_cancel');
      },
      removeOptional: async () => {
        await removeOptionalOfflineFiles();
        void track('offline_remove');
        await refresh();
      },
      applyUpdate: async () => {
        const pack = status?.packageReady === 'full' ? 'full' : status?.packageReady === 'essential' ? 'essential' : null;
        if (!pack) {
          await refresh();
          return;
        }
        setLastPack(pack);
        setDownloading(pack);
        try {
          await applyOfflineUpdate(pack, setProgress);
          void track('offline_update', { pack });
          await refresh();
        } catch (caught) {
          const code = caught instanceof Error ? caught.message : 'failed';
          setError(code);
          await refresh();
          throw caught;
        } finally {
          setDownloading(null);
        }
      },
      canPlay: (gameId: string) => isGameAvailableOffline(gameId),
    }),
    [download, downloading, error, lastPack, progress, refresh, status],
  );

  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export function useOffline() {
  const value = useContext(OfflineContext);
  if (!value) {
    throw new Error('useOffline must be used within OfflineProvider');
  }
  return value;
}
