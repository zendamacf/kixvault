import type { PriceRangeEntry, SizeSystem, VariantPrice } from '@kixvault/shared';

/** A plain US size such as "10" or "10.5". */
const SIZE = String.raw`\d{1,2}(?:\.\d)?`;
const PLAIN_SIZE = new RegExp(`^${SIZE}$`);
/** A size with StockX's "W" (women's) or "Y" (youth) suffix, or none. */
const LABELED_SIZE = new RegExp(`^(${SIZE})([WY])?$`, 'i');

const SUFFIX_SIZE_SYSTEMS: Record<string, SizeSystem> = { W: 'womens', Y: 'youth' };
const SIZE_TYPE_SIZE_SYSTEMS: Record<string, SizeSystem> = { 'us w': 'womens', 'us y': 'youth' };

/**
 * Sizes stored in snapshots and counted in ranges: plain US sizes such as "10" or "10.5", the
 * same ones a pair or grail size can be set to.
 */
export function isTrackableSize(size: string): boolean {
  if (!PLAIN_SIZE.test(size.trim())) {
    return false;
  }

  const value = Number(size);
  return value > 0 && value <= 99;
}

/** A variant a pair or grail can be priced from: a plain size in a known size system. */
export function isTrackableVariant(
  variant: VariantPrice,
): variant is VariantPrice & { sizeSystem: SizeSystem } {
  return variant.sizeSystem !== null && isTrackableSize(variant.size);
}

/** A variant as StockX lists it, or as cached before size systems were stored with it. */
export type ListedVariantPrice = Omit<VariantPrice, 'sizeSystem'> & {
  sizeSystem?: VariantPrice['sizeSystem'];
};

function normalizeVariantSize(variant: ListedVariantPrice): VariantPrice {
  if (variant.sizeSystem !== undefined) {
    return { ...variant, sizeSystem: variant.sizeSystem };
  }

  const match = LABELED_SIZE.exec(variant.size.trim());

  if (!match) {
    return { ...variant, sizeSystem: null };
  }

  const [, size, suffix] = match;
  const sizeSystem = suffix
    ? SUFFIX_SIZE_SYSTEMS[suffix.toUpperCase()]
    : (SIZE_TYPE_SIZE_SYSTEMS[variant.sizeType?.trim().toLowerCase() ?? ''] ?? 'mens');

  return { ...variant, size, sizeSystem };
}

/**
 * Variant prices with their sizes as a pair or grail stores them: a plain size and its size
 * system. StockX labels women's sizes "8W" and youth sizes "5Y"; those become "8" (women's) and
 * "5" (youth). Rows cached after women's-only releases had their "W" dropped still say
 * "us w" in `sizeType`, so they come out women's too. Other labels, such as toddler "5C", keep
 * their label and get no size system. Already normalized variants are left as they are.
 */
export function normalizeVariantSizes(variantPrices: ListedVariantPrice[]): VariantPrice[] {
  return variantPrices.map(normalizeVariantSize);
}

/**
 * Lowest and highest price per date across a product's sizes, newest first.
 *
 * A date only counts when it covers at least half as many sizes as the best-covered date.
 * Before every size was recorded, only the sizes someone owned or wanted got a snapshot, and
 * a range from one or two sizes would look far narrower than it really was.
 */
export function summarizeRangeHistory(
  snapshots: Array<{ snapshotDate: string; price: number }>,
): PriceRangeEntry[] {
  const byDate = new Map<string, { low: number; high: number; sizes: number }>();

  for (const { snapshotDate, price } of snapshots) {
    const entry = byDate.get(snapshotDate);

    if (entry) {
      entry.low = Math.min(entry.low, price);
      entry.high = Math.max(entry.high, price);
      entry.sizes += 1;
    } else {
      byDate.set(snapshotDate, { low: price, high: price, sizes: 1 });
    }
  }

  const mostSizes = Math.max(0, ...[...byDate.values()].map((entry) => entry.sizes));
  const minimumSizes = Math.ceil(mostSizes / 2);

  return [...byDate.entries()]
    .filter(([, entry]) => entry.sizes >= minimumSizes)
    .map(([snapshotDate, { low, high }]) => ({ snapshotDate, low, high }))
    .sort((a, b) => b.snapshotDate.localeCompare(a.snapshotDate));
}
