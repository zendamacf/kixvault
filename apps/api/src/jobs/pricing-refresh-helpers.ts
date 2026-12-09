import type { CatalogSource } from '@kixvault/shared';

/** A collection pair or a grail linked to a catalog product. Grails may have no size. */
export type PriceableRow = {
  catalogSource: CatalogSource;
  catalogId: string;
  sku: string;
  size: string | null;
};

/** A priceable row with a size, so it gets its own market price and snapshots. */
export type SizedPriceableRow = PriceableRow & { size: string };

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
 * One row per (source, SKU, size) to write a market price for. Rows with no size are dropped:
 * their range comes from the product's cached variant prices.
 */
export function dedupeSizedPrices(rows: PriceableRow[]): SizedPriceableRow[] {
  const seen = new Map<string, SizedPriceableRow>();

  for (const row of rows) {
    if (row.size === null) {
      continue;
    }

    // Both size columns are numeric(4,1), so equal sizes read back as the same string.
    const key = `${row.catalogSource}:${row.sku}:${row.size}`;

    if (!seen.has(key)) {
      seen.set(key, { ...row, size: row.size });
    }
  }

  return [...seen.values()];
}

export function hasCompletedRefreshThisWeek(
  completedRuns: Array<{ startedAt: Date }>,
  now: Date,
): boolean {
  const weekStart = getWeekStartUtc(now);
  return completedRuns.some((run) => run.startedAt >= weekStart);
}
