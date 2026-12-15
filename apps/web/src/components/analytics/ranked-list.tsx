import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { cn } from '@/lib/utils';

export type RankedRow = {
  sneakerId: string;
  name: string;
  /** The formatted value, shown at the end of the row. */
  value: string;
  /** How long the bar is, from 0 to 1. */
  fraction: number;
  /** Shows a thumbnail before the name when set; `null` is a pair without an image. */
  imageUrl?: string | null;
  /** False for a deleted pair, which is listed without a link. */
  available?: boolean;
};

/** Where the pair page's back link returns to. */
export type RankedListSource = { from: 'analytics' } | { from: 'summaries'; month: string };

type RankedListProps = {
  rows: RankedRow[];
  /** Which page the rows are on. Defaults to analytics. */
  source?: RankedListSource;
  /** Tailwind class for the bar, so a list can take the color of what it counts. */
  barClassName?: string;
};

/**
 * Pairs in rank order, each with its value at the end of the row and a thin bar under it.
 */
export function RankedList({
  rows,
  source = { from: 'analytics' },
  barClassName = 'bg-chart-1',
}: RankedListProps) {
  return (
    <ol className="space-y-3">
      {rows.map((row, index) => {
        const rank = <span className="mr-2 text-muted-foreground tabular-nums">{index + 1}.</span>;
        const name: ReactNode = (
          <>
            {rank}
            {row.name}
          </>
        );

        return (
          <li key={row.sneakerId} className="flex items-center gap-3">
            {row.imageUrl !== undefined ? (
              <SneakerThumbnail
                imageUrl={row.imageUrl}
                alt=""
                className="size-12 shrink-0 rounded-lg bg-background p-1"
              />
            ) : null}
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-baseline justify-between gap-4 text-sm">
                {row.available === false ? (
                  <span className="min-w-0 truncate font-medium">{name}</span>
                ) : (
                  <Link
                    to="/sneakers/$sneakerId"
                    params={{ sneakerId: row.sneakerId }}
                    search={source}
                    className="min-w-0 truncate rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {name}
                  </Link>
                )}
                <span className="shrink-0 font-medium tabular-nums">{row.value}</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted" aria-hidden>
                <div
                  className={cn('h-full rounded-full', barClassName)}
                  style={{ width: `${row.fraction * 100}%` }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
