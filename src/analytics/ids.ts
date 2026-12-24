import AsyncStorage from '@react-native-async-storage/async-storage';
import { storageKeys } from '../storage/keys';

function randomId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const value = (Math.random() * 16) | 0;
    const next = char === 'x' ? value : (value & 0x3) | 0x8;
    return next.toString(16);
  });
}

export async function peekInstallId(): Promise<string | null> {
  return AsyncStorage.getItem(storageKeys.installId);
}

export async function getInstallId(): Promise<string> {
  const existing = await peekInstallId();
  if (existing) return existing;
  const created = randomId();
  await AsyncStorage.setItem(storageKeys.installId, created);
  return created;
}

export function newEventId() {
  return randomId();
}
