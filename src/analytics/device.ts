import { Platform } from 'react-native';
import { APP_VERSION } from './config';
import type { AnalyticsEnv } from './types';

export function analyticsEnv(): AnalyticsEnv {
  if (typeof __DEV__ !== 'undefined' && __DEV__) return 'development';
  if (typeof window !== 'undefined') {
    const host = window.location?.hostname ?? '';
    if (host === 'localhost' || host === '127.0.0.1') return 'development';
    if (host.endsWith('.vercel.app') && host !== 'chereka-chewata.vercel.app') return 'preview';
  }
  return 'production';
}

export function platformName() {
  return Platform.OS;
}

export function browserFamily() {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return null;
  const ua = navigator.userAgent;
  if (/Edg\//.test(ua)) return 'edge';
  if (/Chrome\//.test(ua) && !/Edg\//.test(ua)) return 'chrome';
  if (/Safari\//.test(ua) && !/Chrome\//.test(ua)) return 'safari';
  if (/Firefox\//.test(ua)) return 'firefox';
  return 'other';
}

export function isPwa() {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    ('standalone' in navigator && Boolean((navigator as { standalone?: boolean }).standalone))
  );
}

export function isOnline() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine !== false;
}

export function referrer() {
  if (typeof document === 'undefined') return null;
  return document.referrer ? document.referrer.slice(0, 180) : null;
}

export { APP_VERSION };
