import { useSyncExternalStore } from 'react';

/** Tracks a CSS media query. Reports `fallback` where `matchMedia` is unavailable. */
export function useMediaQuery(query: string, fallback = true): boolean {
  const supported = typeof window.matchMedia === 'function';

  return useSyncExternalStore(
    (onChange) => {
      if (!supported) {
        return () => {};
      }

      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);

      return () => list.removeEventListener('change', onChange);
    },
    () => (supported ? window.matchMedia(query).matches : fallback),
    () => fallback,
  );
}
