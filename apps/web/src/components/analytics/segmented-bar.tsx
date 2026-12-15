import { formatPercent } from '@/lib/utils';

export type SegmentRow = { key: string; label: string; count: number; color: string };

/**
 * Part-to-whole as one bar with a gap between segments, and a legend that gives each part's
 * count and share. The legend is the chart's text alternative, so the colors never carry the
 * meaning alone.
 */
export function SegmentedBar({ rows, ariaLabel }: { rows: SegmentRow[]; ariaLabel: string }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0);

  return (
    <div className="space-y-4">
      <div
        role="img"
        aria-label={ariaLabel}
        className="flex h-8 gap-0.5 overflow-hidden rounded-lg"
      >
        {rows.map((row) => (
          <div
            key={row.key}
            className="min-w-1.5"
            style={{ flex: `${row.count} 1 0`, backgroundColor: row.color }}
          />
        ))}
      </div>
      <ul className="space-y-2 text-sm">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2">
              <span
                className="size-3 rounded-sm"
                style={{ backgroundColor: row.color }}
                aria-hidden="true"
              />
              {row.label}
            </span>
            <span className="tabular-nums">
              <span className="font-medium">{row.count}</span>
              <span className="ml-2 text-muted-foreground">
                {formatPercent(total > 0 ? row.count / total : 0)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
