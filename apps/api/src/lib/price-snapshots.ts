import { priceSnapshots } from '@kixvault/db';
import { and, inArray, or } from 'drizzle-orm';
import type { AnalyticsSnapshot } from './analytics';
import { isCatalogPriced } from './catalog-priced';
import { db } from './db';
import type { PricedItem } from './pricing';

/**
 * Price snapshots for charting the given items: their own size, or every size for an item with
 * no size (a grail's range). Every size of a product gets a snapshot, so loading whole SKUs
 * would fetch far more rows than a pair needs. Items without a catalog link are skipped.
 */
export async function loadSnapshotsForItems(items: PricedItem[]): Promise<AnalyticsSnapshot[]> {
  const sizedSkus = new Set<string>();
  const sizes = new Set<string>();
  const allSizeSkus = new Set<string>();

  for (const item of items) {
    if (!isCatalogPriced(item)) {
      continue;
    }

    if (item.size === null) {
      allSizeSkus.add(item.sku);
    } else {
      sizedSkus.add(item.sku);
      sizes.add(item.size);
    }
  }

  // SKUs and sizes are matched separately, so this can also load another tracked size (or size
  // system) of a SKU; the analytics builders key snapshots by SKU, size and size system, so
  // extras are ignored.
  const conditions = [
    ...(sizedSkus.size > 0
      ? [and(inArray(priceSnapshots.sku, [...sizedSkus]), inArray(priceSnapshots.size, [...sizes]))]
      : []),
    ...(allSizeSkus.size > 0 ? [inArray(priceSnapshots.sku, [...allSizeSkus])] : []),
  ];

  if (conditions.length === 0) {
    return [];
  }

  const rows = await db
    .select()
    .from(priceSnapshots)
    .where(or(...conditions));

  return rows.map((row) => ({
    catalogSource: row.catalogSource,
    sku: row.sku,
    size: row.size,
    sizeSystem: row.sizeSystem,
    snapshotDate: row.snapshotDate.toISOString().slice(0, 10),
    price: row.price,
  }));
}
