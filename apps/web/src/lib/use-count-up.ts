import { useEffect, useRef, useState } from 'react';

/** Ids already counted up this session, so coming back to a page shows the numbers at once. */
const played = new Set<string>();

function motionAllowed(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: no-preference)').matches
  );
}

/**
 * Counts from 0 up to `value` the first time a figure with this `id` mounts. After that, and
 * with reduced motion, it returns `value` unchanged. Mount it where the figure first shows.
 */
export function useCountUp(value: number, id: string, duration = 700): number {
  const [animate] = useState(() => !played.has(id) && motionAllowed());
  const [display, setDisplay] = useState(animate ? 0 : value);
  const finished = useRef(!animate);

  useEffect(() => {
    if (finished.current) {
      setDisplay(value);
      return;
    }

    played.add(id);
    const startedAt = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      setDisplay(value * (1 - (1 - progress) ** 3));

      if (progress < 1) {
        frame = requestAnimationFrame(tick);
      } else {
        finished.current = true;
      }
    };

    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [value, id, duration]);

  return display;
}
