import type { PriceRangeEntry, VariantPrice } from '@kixvault/shared';

/** A plain US size such as "10" or "10.5". */
const SIZE = String.raw`\d{1,2}(?:\.\d)?`;
const PLAIN_SIZE = new RegExp(`^${SIZE}$`);
const WOMENS_SIZE = new RegExp(`^(${SIZE})W$`, 'i');

/**
 * Sizes stored in snapshots and counted in ranges: plain US sizes such as "10" or "10.5", the
 * same ones a pair or grail size can be set to. Youth ("5Y") and women's ("8W") labels are left
 * out; they cannot be stored as a numeric size. Women's-only releases are counted, because
 * `normalizeVariantSizes` turns their "8W" labels into "8" when prices are read.
 */
export function isTrackableSize(size: string): boolean {
  if (!PLAIN_SIZE.test(size.trim())) {
    return false;
  }

  const value = Number(size);
  return value > 0 && value <= 99;
}

/**
 * Variant prices with their sizes as a pair or grail stores them. StockX labels the sizes of a
 * women's-only release "8W", "8.5W", ...; those become plain "8", "8.5". When a product also
 * lists other sizes (a unisex release), a plain size means men's, so nothing is changed and the
 * "W" sizes stay untracked.
 */
export function normalizeVariantSizes(variantPrices: VariantPrice[]): VariantPrice[] {
  if (!variantPrices.every((variant) => WOMENS_SIZE.test(variant.size))) {
    return variantPrices;
  }

  return variantPrices.map((variant) => ({
    ...variant,
    size: variant.size.replace(WOMENS_SIZE, '$1'),
  }));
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
