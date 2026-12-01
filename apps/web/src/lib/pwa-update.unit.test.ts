import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { toast } from 'sonner';
import { showUpdateToast, UPDATE_TOAST_ID, watchForUpdates } from './pwa-update';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: state });
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('watchForUpdates', () => {
  let stop: () => void = () => {};
  const update = mock(() => Promise.resolve());

  beforeEach(() => {
    update.mockClear();
  });

  afterEach(() => {
    stop();
    setVisibility('visible');
  });

  test('checks for an update on each interval', async () => {
    stop = watchForUpdates({ update }, 10);

    await sleep(35);

    expect(update.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  test('checks for an update when the app is shown again', () => {
    stop = watchForUpdates({ update }, 60_000);

    setVisibility('hidden');
    expect(update).not.toHaveBeenCalled();

    setVisibility('visible');
    expect(update).toHaveBeenCalledTimes(1);
  });

  test('stops checking after cleanup', async () => {
    watchForUpdates({ update }, 10)();

    await sleep(25);
    setVisibility('visible');

    expect(update).not.toHaveBeenCalled();
  });

  test('ignores a failed check', async () => {
    const failing = mock(() => Promise.reject(new Error('offline')));
    stop = watchForUpdates({ update: failing }, 60_000);

    setVisibility('visible');
    await sleep(0);

    expect(failing).toHaveBeenCalledTimes(1);
  });
});

describe('showUpdateToast', () => {
  test('shows one toast that stays until the user reloads', () => {
    const toastSpy = spyOn(toast, 'message').mockImplementation(() => UPDATE_TOAST_ID);
    const onReload = mock(() => {});
    showUpdateToast(onReload);

    const [message, options] = toastSpy.mock.calls[0] as unknown as [
      string,
      { id: string; duration: number; action: { label: string; onClick: () => void } },
    ];

    expect(message).toBe('A new version of KixVault is available.');
    expect(options.id).toBe(UPDATE_TOAST_ID);
    expect(options.duration).toBe(Number.POSITIVE_INFINITY);
    expect(options.action.label).toBe('Reload');

    options.action.onClick();
    expect(onReload).toHaveBeenCalledTimes(1);

    toastSpy.mockRestore();
  });
});
