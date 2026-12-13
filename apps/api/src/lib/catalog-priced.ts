/**
 * True when the catalog can price an item: it has a catalog link and is not a rep. Every price
 * lookup goes through this, so a rep can never pick up the price of the real pair it copies.
 * Kept apart from `pricing.ts` so `analytics.ts` can use it without importing the database.
 */
export function isCatalogPriced<
  T extends { catalogSource: string | null; sku: string | null; isReplica?: boolean },
>(item: T): item is T & { catalogSource: string; sku: string } {
  return !item.isReplica && Boolean(item.catalogSource && item.sku);
}
