import { cn } from '@/lib/utils';

/**
 * A tiny trend line with a soft fill, drawn in the current text color. Decorative: the figure it
 * sits beside carries the meaning, so it is hidden from assistive tech.
 */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) {
    return null;
  }

  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * 100;
    const y = 30 - ((value - min) / range) * 28;

    return `${x.toFixed(2)},${y.toFixed(2)}`;
  });
  const line = `M${points.join(' L')}`;

  return (
    <svg
      aria-hidden
      viewBox="0 0 100 32"
      preserveAspectRatio="none"
      className={cn('h-12 w-full overflow-visible', className)}
    >
      <path d={`${line} L100,32 L0,32 Z`} fill="currentColor" opacity={0.12} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** A handful of bars scaled to the largest value, with the last one in full color. Decorative. */
export function MiniBars({ values, className }: { values: number[]; className?: string }) {
  if (values.length === 0) {
    return null;
  }

  const max = Math.max(...values) || 1;

  return (
    <div aria-hidden className={cn('flex h-10 items-end gap-1', className)}>
      {values.map((value, index) => (
        <div
          // Bars are positional and never reorder.
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed positions
          key={index}
          className={cn(
            'flex-1 rounded-sm bg-current',
            index === values.length - 1 ? 'opacity-100' : 'opacity-25',
          )}
          style={{ height: `${Math.max(8, (value / max) * 100)}%` }}
        />
      ))}
    </div>
  );
}
