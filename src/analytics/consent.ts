import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '../storage/keys';
import type { ConsentState } from './types';

type Listener = (state: ConsentState) => void;

let current: ConsentState = 'unknown';
const listeners = new Set<Listener>();

export function getConsent(): ConsentState {
  return current;
}

export function subscribeConsent(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) listener(current);
}

export async function loadConsent(): Promise<ConsentState> {
  try {
    const raw = await AsyncStorage.getItem(storageKeys.analyticsConsent);
    current = raw === 'accepted' || raw === 'declined' ? raw : 'unknown';
  } catch {
    current = 'unknown';
  }
  emit();
  return current;
}

export async function setConsent(next: Exclude<ConsentState, 'unknown'>) {
  current = next;
  await AsyncStorage.setItem(storageKeys.analyticsConsent, next);
  emit();
}
