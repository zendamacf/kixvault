import type { MarketPriceSource, SneakerCondition } from '@kixvault/shared';
import { i18n } from '@/i18n';

/**
 * The note that market prices are for deadstock pairs. Left out for deadstock pairs, and for the
 * owner's own value, which already reflects the pair's condition.
 */
export function getMarketValueDisclaimer(
  condition: SneakerCondition | string,
  source?: MarketPriceSource | null,
): string | null {
  if (condition !== 'deadstock' && source !== 'manual') {
    return i18n.t('pricing.deadstockDisclaimer');
  }

  return null;
}

/** Returns price snapshots sorted oldest-first for charting (the API returns newest-first). */
export function sortSnapshotsAscending<T extends { snapshotDate: string }>(history: T[]): T[] {
  return [...history].sort((a, b) => a.snapshotDate.localeCompare(b.snapshotDate));
}

/** Dash pattern for price lines that depend on size, e.g. the edges of a grail's price range. */
export const RANGE_LINE_DASH = '5 4';
