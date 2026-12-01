import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect, useRef } from 'react';
import { showUpdateToast, watchForUpdates } from '@/lib/pwa-update';

/**
 * Registers the service worker. When a new version is deployed, shows a toast that asks the
 * user to reload. The app never reloads by itself, so a half-filled form is not lost.
 */
export function PwaUpdatePrompt() {
  const stopWatching = useRef<(() => void) | null>(null);

  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      stopWatching.current?.();
      stopWatching.current = watchForUpdates(registration);
    },
  });

  useEffect(() => () => stopWatching.current?.(), []);

  useEffect(() => {
    if (needRefresh) showUpdateToast(() => void updateServiceWorker(true));
  }, [needRefresh, updateServiceWorker]);

  return null;
}
