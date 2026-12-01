import { APP_NAME } from '@kixvault/shared';
import { toast } from 'sonner';
import { i18n } from '@/i18n';

/** How often an open app checks for a new service worker. */
export const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

export const UPDATE_TOAST_ID = 'pwa-update';

type UpdatableRegistration = { update: () => Promise<unknown> };

/**
 * Checks for a new service worker every hour and each time the app is shown again.
 * Returns a function that stops the checks.
 */
export function watchForUpdates(
  registration: UpdatableRegistration,
  intervalMs = UPDATE_CHECK_INTERVAL_MS,
): () => void {
  const check = () => {
    if (!navigator.onLine) return;
    registration.update().catch(() => {
      // A failed check is not a problem. The next check tries again.
    });
  };

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') check();
  };

  const interval = setInterval(check, intervalMs);
  document.addEventListener('visibilitychange', onVisibilityChange);

  return () => {
    clearInterval(interval);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  };
}

/** Shows a toast that stays until the user reloads to the new version or closes it. */
export function showUpdateToast(onReload: () => void): void {
  toast.message(i18n.t('pwa.updateAvailable', { appName: APP_NAME }), {
    id: UPDATE_TOAST_ID,
    duration: Number.POSITIVE_INFINITY,
    action: {
      label: i18n.t('pwa.reload'),
      onClick: onReload,
    },
  });
}
