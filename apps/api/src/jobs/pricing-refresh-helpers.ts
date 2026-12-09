import type { CatalogSource, SizeSystem } from '@kixvault/shared';
import type { TrackedSize } from '../lib/pricing';

/** A collection pair or a grail linked to a catalog product. Grails may have no size. */
export type PriceableRow = {
  catalogSource: CatalogSource;
  catalogId: string;
  sku: string;
  size: string | null;
  sizeSystem: SizeSystem;
};

export function getWeekStartUtc(date: Date): Date {
  const weekStart = new Date(date);
  const day = weekStart.getUTCDay();
  weekStart.setUTCDate(weekStart.getUTCDate() - day);
  weekStart.setUTCHours(0, 0, 0, 0);
  return weekStart;
}

export function dedupeCatalogProducts(rows: PriceableRow[]): Map<string, PriceableRow> {
  const products = new Map<string, PriceableRow>();

  for (const row of rows) {
    const key = `${row.catalogSource}:${row.catalogId}`;

    if (!products.has(key)) {
      products.set(key, row);
    }
  }

  return products;
}

/**
 * The sizes to store a market price for, per catalog product (keyed like
 * `dedupeCatalogProducts`), each size and size system listed once. Rows with no size are left
 * out: their product still gets a snapshot for every size, which is what their range comes from.
 */
export function groupSizesByProduct(rows: PriceableRow[]): Map<string, TrackedSize[]> {
  const sizes = new Map<string, Map<string, TrackedSize>>();

  for (const row of rows) {
    if (row.size === null) {
      continue;
    }

    const key = `${row.catalogSource}:${row.catalogId}`;
    const size = Number(row.size);
    const productSizes = sizes.get(key) ?? new Map<string, TrackedSize>();
    productSizes.set(`${row.sizeSystem}:${size}`, { size, sizeSystem: row.sizeSystem });
    sizes.set(key, productSizes);
  }

  return new Map([...sizes].map(([key, productSizes]) => [key, [...productSizes.values()]]));
}

export function hasCompletedRefreshThisWeek(
  completedRuns: Array<{ startedAt: Date }>,
  now: Date,
): boolean {
  const weekStart = getWeekStartUtc(now);
  return completedRuns.some((run) => run.startedAt >= weekStart);
}
