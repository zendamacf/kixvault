import type { WishlistPriority } from '@kixvault/shared';
import { toast } from 'sonner';
import { i18n } from '@/i18n';

export type ClearedGrailSummary = {
  brand: string;
  model: string;
};

export function formatWishlistPriority(priority: WishlistPriority): string {
  switch (priority) {
    case 'low':
    case 'high':
      return i18n.t(`priority.${priority}`);
    default:
      return i18n.t('priority.medium');
  }
}

export function getWishlistPriorityDotClassName(priority: WishlistPriority): string {
  switch (priority) {
    case 'low':
      return 'border border-muted-foreground bg-transparent';
    case 'high':
      return 'bg-primary';
    default:
      return 'bg-muted-foreground';
  }
}

export function formatGrailClearedMessage(clearedGrails: ClearedGrailSummary[]): string {
  return i18n.t('grails.cleared', { count: clearedGrails.length });
}

export function showGrailClearedToast(clearedGrails: ClearedGrailSummary[]) {
  if (clearedGrails.length === 0) {
    return;
  }

  toast.message(formatGrailClearedMessage(clearedGrails), { icon: '🎉' });
}

/** The release date as a local date, or null. Date-only strings are not parsed as UTC. */
function parseReleaseDate(value: string | null): Date | null {
  if (!value) {
    return null;
  }

  const [year, month, day] = value.slice(0, 10).split('-').map(Number);

  if (!year || !month || !day) {
    return null;
  }

  return new Date(year, month - 1, day);
}

/** The release date when the pair has not dropped yet, else null. */
export function getUpcomingRelease(value: string | null, now = new Date()): Date | null {
  const date = parseReleaseDate(value);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return date && date >= today ? date : null;
}

const PRIORITY_RANK: Record<WishlistPriority, number> = { high: 0, medium: 1, low: 2 };

export function compareWishlistPriority(a: WishlistPriority, b: WishlistPriority): number {
  return PRIORITY_RANK[a] - PRIORITY_RANK[b];
}

/**
 * What a grail costs: its size's market price, or the range across sizes when it has no size.
 * Null when nothing is priced yet. A single price has equal bounds.
 */
export function getGrailPriceBounds(item: {
  targetSize: number | null;
  currentMarketPrice: number | null;
  priceRange: { low: number; high: number } | null;
}): { low: number; high: number } | null {
  if (item.targetSize != null) {
    return item.currentMarketPrice != null
      ? { low: item.currentMarketPrice, high: item.currentMarketPrice }
      : null;
  }

  return item.priceRange;
}
