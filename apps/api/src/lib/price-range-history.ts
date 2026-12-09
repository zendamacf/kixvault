import type { PriceRangeEntry } from '@kixvault/shared';

/**
 * Sizes stored in snapshots and counted in ranges: plain US sizes such as "10" or "10.5", the
 * same ones a pair or grail size can be set to. Youth ("5Y") and women's ("8W") labels are left
 * out; they cannot be stored as a numeric size.
 */
export function isTrackableSize(size: string): boolean {
  if (!/^\d{1,2}(\.\d)?$/.test(size.trim())) {
    return false;
  }

  const value = Number(size);
  return value > 0 && value <= 99;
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
