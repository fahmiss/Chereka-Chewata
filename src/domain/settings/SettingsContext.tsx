import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { clearContentHistory } from '../../storage/contentHistory';
import { loadSettings, saveSettings } from '../../storage/settings';
import { featureFlags } from '../../config/features';
import { setSettingsSnapshot } from './snapshot';
import {
  defaultSettings,
  type AppSettings,
  type ContentLanguage,
  type InterfaceLanguage,
} from './types';

type SettingsContextValue = {
  settings: AppSettings;
  ready: boolean;
  setSoundEnabled: (value: boolean) => void;
  setVibrationEnabled: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
  setInterfaceLanguage: (value: InterfaceLanguage) => void;
  setContentLanguage: (value: ContentLanguage) => void;
  /** Persist a full language pair (used by the first-launch gate). */
  setLanguages: (interfaceLanguage: InterfaceLanguage, contentLanguage: ContentLanguage) => void;
  /** One choice for both menus and game cards. */
  setLanguage: (language: InterfaceLanguage) => void;
  resetCardHistory: () => Promise<void>;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    void loadSettings().then((loaded) => {
      if (!alive) return;
      const interfaceLanguage = featureFlags.amharicInterface ? loaded.interfaceLanguage : 'en';
      const effective = {
        ...loaded,
        interfaceLanguage,
        // One language now drives both menus and cards. Old mixed/split
        // choices collapse onto the interface language.
        contentLanguage: featureFlags.amharicContent ? interfaceLanguage : 'en',
      } satisfies AppSettings;
      setSettings(effective);
      setSettingsSnapshot(effective);
      if (
        loaded.interfaceLanguage !== effective.interfaceLanguage ||
        loaded.contentLanguage !== effective.contentLanguage
      ) {
        void saveSettings(effective);
      }
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  const commit = useCallback((next: AppSettings) => {
    const interfaceLanguage = featureFlags.amharicInterface ? next.interfaceLanguage : 'en';
    const effective = {
      ...next,
      interfaceLanguage,
      contentLanguage: featureFlags.amharicContent ? interfaceLanguage : 'en',
    } satisfies AppSettings;
    setSettings(effective);
    setSettingsSnapshot(effective);
    void saveSettings(effective);
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      ready,
      setSoundEnabled: (soundEnabled) => commit({ ...settings, soundEnabled }),
      setVibrationEnabled: (vibrationEnabled) => commit({ ...settings, vibrationEnabled }),
      setReduceMotion: (reduceMotion) => commit({ ...settings, reduceMotion }),
      setInterfaceLanguage: (interfaceLanguage) => commit({ ...settings, interfaceLanguage }),
      setContentLanguage: (contentLanguage) => commit({ ...settings, contentLanguage }),
      setLanguages: (interfaceLanguage, contentLanguage) =>
        commit({ ...settings, interfaceLanguage, contentLanguage }),
      setLanguage: (language) =>
        commit({ ...settings, interfaceLanguage: language, contentLanguage: language }),
      resetCardHistory: () => clearContentHistory(),
    }),
    [settings, ready, commit],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
