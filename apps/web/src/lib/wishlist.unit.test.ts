import { describe, expect, test } from 'bun:test';
import type { WishlistPriority } from '@kixvault/shared';
import {
  compareWishlistPriority,
  formatGrailClearedMessage,
  formatWishlistPriority,
  getGrailPriceBounds,
  getUpcomingRelease,
  getWishlistPriorityDotClassName,
} from './wishlist';

describe('formatWishlistPriority', () => {
  test('labels each priority level', () => {
    expect(formatWishlistPriority('low')).toBe('Low priority');
    expect(formatWishlistPriority('medium')).toBe('Medium priority');
    expect(formatWishlistPriority('high')).toBe('High priority');
  });
});

describe('getWishlistPriorityDotClassName', () => {
  test('returns distinct classes per priority', () => {
    expect(getWishlistPriorityDotClassName('low')).toContain('muted-foreground');
    expect(getWishlistPriorityDotClassName('medium')).toContain('bg-muted-foreground');
    expect(getWishlistPriorityDotClassName('high')).toContain('bg-primary');
  });
});

describe('formatGrailClearedMessage', () => {
  test('uses singular copy for one grail', () => {
    expect(formatGrailClearedMessage([{ brand: 'Nike', model: 'Dunk Low' }])).toBe(
      'Congrats, you got your grail!',
    );
  });

  test('uses plural copy for multiple grails', () => {
    expect(
      formatGrailClearedMessage([
        { brand: 'Nike', model: 'Dunk Low' },
        { brand: 'Adidas', model: 'Samba' },
      ]),
    ).toBe('Congrats, you got 2 grails!');
  });
});

describe('getUpcomingRelease', () => {
  const now = new Date(2026, 5, 15, 18, 0);

  test('returns a future or same-day release as a local date', () => {
    expect(getUpcomingRelease('2026-06-15', now)?.getDate()).toBe(15);
    expect(getUpcomingRelease('2026-12-01', now)?.getMonth()).toBe(11);
  });

  test('returns null for a past, missing or invalid date', () => {
    expect(getUpcomingRelease('2026-06-14', now)).toBeNull();
    expect(getUpcomingRelease(null, now)).toBeNull();
    expect(getUpcomingRelease('soon', now)).toBeNull();
  });
});

describe('compareWishlistPriority', () => {
  test('orders high before medium before low', () => {
    expect((['low', 'high', 'medium'] as WishlistPriority[]).sort(compareWishlistPriority)).toEqual(
      ['high', 'medium', 'low'],
    );
  });
});

describe('getGrailPriceBounds', () => {
  const range = { low: 100, high: 300 };

  test('uses the market price for a grail with a size', () => {
    expect(
      getGrailPriceBounds({ targetSize: 10, currentMarketPrice: 150, priceRange: range }),
    ).toEqual({ low: 150, high: 150 });
    expect(
      getGrailPriceBounds({ targetSize: 10, currentMarketPrice: null, priceRange: range }),
    ).toBeNull();
  });

  test('uses the range across sizes for a grail without one', () => {
    expect(
      getGrailPriceBounds({ targetSize: null, currentMarketPrice: null, priceRange: range }),
    ).toEqual(range);
    expect(
      getGrailPriceBounds({ targetSize: null, currentMarketPrice: null, priceRange: null }),
    ).toBeNull();
  });
});
