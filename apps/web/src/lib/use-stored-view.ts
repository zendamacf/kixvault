import { useState } from 'react';

export type ListView = 'grid' | 'list';

/** Grid or list, remembered per page in localStorage. Falls back to the grid when storage fails. */
export function useStoredView(storageKey: string): [ListView, (next: ListView) => void] {
  const [view, setView] = useState<ListView>(() => {
    try {
      return window.localStorage.getItem(storageKey) === 'list' ? 'list' : 'grid';
    } catch {
      return 'grid';
    }
  });

  function changeView(next: ListView) {
    setView(next);

    try {
      window.localStorage.setItem(storageKey, next);
    } catch {
      // Storage can be unavailable. The view then resets to the grid on the next visit.
    }
  }

  return [view, changeView];
}
