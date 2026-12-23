import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { isPwa } from '../analytics/device';
import { storageKeys } from '../storage/keys';

const SNOOZE_MS = 7 * 86_400_000;

export type HomePromptState = {
  visits: number;
  snoozeUntil: number;
};

const EMPTY: HomePromptState = { visits: 0, snoozeUntil: 0 };

let sessionCounted = false;

export function isMobileBrowser() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod|Android/i.test(ua)) return true;
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) return true;
  return window.matchMedia?.('(pointer: coarse)').matches === true && window.innerWidth < 900;
}

export function installPlatform(): 'ios' | 'android' | 'other' {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  return 'other';
}

export async function loadHomePromptState(): Promise<HomePromptState> {
  try {
    const raw = await AsyncStorage.getItem(storageKeys.homeInstallPrompt);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<HomePromptState>;
    return {
      visits: typeof parsed.visits === 'number' ? parsed.visits : 0,
      snoozeUntil: typeof parsed.snoozeUntil === 'number' ? parsed.snoozeUntil : 0,
    };
  } catch {
    return { ...EMPTY };
  }
}

async function saveHomePromptState(state: HomePromptState) {
  await AsyncStorage.setItem(storageKeys.homeInstallPrompt, JSON.stringify(state));
}

export async function recordHomeVisit(): Promise<HomePromptState> {
  const state = await loadHomePromptState();
  if (sessionCounted) return state;
  sessionCounted = true;
  const next = { ...state, visits: state.visits + 1 };
  await saveHomePromptState(next);
  return next;
}

export async function snoozeHomePrompt() {
  const state = await loadHomePromptState();
  await saveHomePromptState({ ...state, snoozeUntil: Date.now() + SNOOZE_MS });
}

export function canOfferHomeInstall(options: {
  consentKnown: boolean;
  visits: number;
  snoozeUntil: number;
  playedAGame: boolean;
}) {
  if (Platform.OS !== 'web') return false;
  if (!options.consentKnown) return false;
  if (isPwa()) return false;
  if (!isMobileBrowser()) return false;
  if (options.snoozeUntil > Date.now()) return false;
  return options.visits >= 2 || options.playedAGame;
}
