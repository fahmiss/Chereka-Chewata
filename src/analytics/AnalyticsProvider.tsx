import { useEffect, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { loadConsent } from './consent';
import { flushQueue, recordError, startAppSession } from './client';
import { bindPlayClockLifecycle } from './playtime';

export function AnalyticsProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    let alive = true;
    void loadConsent().then(() => {
      if (!alive) return;
      void startAppSession();
    });

    const unbindClock = bindPlayClockLifecycle();
    const appSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void flushQueue();
    });

    const onOnline = () => {
      void flushQueue();
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.addEventListener('online', onOnline);
      window.addEventListener('error', (event) => {
        void recordError(event.message || 'window-error', event.error?.stack);
      });
      window.addEventListener('unhandledrejection', (event) => {
        const reason = event.reason;
        const message = reason instanceof Error ? reason.message : String(reason ?? 'unhandledrejection');
        const stack = reason instanceof Error ? reason.stack : undefined;
        void recordError(message, stack);
      });
    }

    return () => {
      alive = false;
      unbindClock();
      appSub.remove();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.removeEventListener('online', onOnline);
      }
    };
  }, []);

  return children;
}
