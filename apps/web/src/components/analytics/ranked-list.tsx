import { Link } from '@tanstack/react-router';

export type RankedRow = {
  sneakerId: string;
  name: string;
  /** The formatted value, shown at the end of the row. */
  value: string;
  /** How long the bar is, from 0 to 1. */
  fraction: number;
};

/**
 * Pairs in rank order, each with its value at the end of the row and a thin bar under it.
 * `barClassName` is the measure's color, so a ranking reads the same as the chart of that measure.
 */
export function RankedList({ rows, barClassName }: { rows: RankedRow[]; barClassName: string }) {
  return (
    <ol className="space-y-3">
      {rows.map((row, index) => (
        <li key={row.sneakerId} className="space-y-1">
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <Link
              to="/sneakers/$sneakerId"
              params={{ sneakerId: row.sneakerId }}
              search={{ from: 'analytics' }}
              className="min-w-0 truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="mr-2 text-muted-foreground tabular-nums">{index + 1}.</span>
              {row.name}
            </Link>
            <span className="shrink-0 font-medium tabular-nums">{row.value}</span>
          </div>
          <div className="h-1.5 rounded-full bg-muted" aria-hidden>
            <div
              className={`h-full rounded-full ${barClassName}`}
              style={{ width: `${row.fraction * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
