import { describe, expect, test } from 'bun:test';
import type { VariantPrice } from '@kixvault/shared';
import {
  isTrackableSize,
  normalizeVariantSizes,
  summarizeRangeHistory,
} from './price-range-history';

function variant(size: string, sizeType = 'us m'): VariantPrice {
  return { size, sizeType, price: 100, variantId: `v-${size}` };
}

describe('isTrackableSize', () => {
  test('accepts plain US sizes', () => {
    expect(['4', '10', '10.5', '14', '18'].every(isTrackableSize)).toBe(true);
  });

  test('rejects youth, women and other labels', () => {
    expect(['5Y', '3.5Y', '8W', '10.5W', 'OS', '', '0', '10.25', '120'].some(isTrackableSize)).toBe(
      false,
    );
  });
});

describe('normalizeVariantSizes', () => {
  test('drops the "W" when every size is a women\'s size', () => {
    const womensOnly = [variant('11.5W', 'us w'), variant('13W', 'us w')];

    expect(normalizeVariantSizes(womensOnly)).toEqual([
      { ...variant('11.5W', 'us w'), size: '11.5' },
      { ...variant('13W', 'us w'), size: '13' },
    ]);
  });

  test('leaves unisex releases and empty lists unchanged', () => {
    const unisex = [variant('10'), variant('13W', 'us w')];

    expect(normalizeVariantSizes(unisex)).toBe(unisex);
    expect(normalizeVariantSizes([])).toEqual([]);
  });
});

describe('summarizeRangeHistory', () => {
  test('returns the daily low and high, newest first', () => {
    expect(
      summarizeRangeHistory([
        { snapshotDate: '2026-07-01', price: 200 },
        { snapshotDate: '2026-07-01', price: 150 },
        { snapshotDate: '2026-07-08', price: 210 },
        { snapshotDate: '2026-07-08', price: 160 },
      ]),
    ).toEqual([
      { snapshotDate: '2026-07-08', low: 160, high: 210 },
      { snapshotDate: '2026-07-01', low: 150, high: 200 },
    ]);
  });

  test('skips dates that cover fewer than half the sizes of the best-covered date', () => {
    const fullDate = [100, 120, 140, 160].map((price) => ({ snapshotDate: '2026-07-01', price }));

    expect(
      summarizeRangeHistory([
        ...fullDate,
        { snapshotDate: '2026-06-24', price: 130 },
        { snapshotDate: '2026-06-17', price: 110 },
        { snapshotDate: '2026-06-17', price: 150 },
      ]),
    ).toEqual([
      { snapshotDate: '2026-07-01', low: 100, high: 160 },
      { snapshotDate: '2026-06-17', low: 110, high: 150 },
    ]);
  });

  test('returns nothing without snapshots', () => {
    expect(summarizeRangeHistory([])).toEqual([]);
  });
});
