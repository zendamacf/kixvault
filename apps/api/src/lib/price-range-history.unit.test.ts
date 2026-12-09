import { describe, expect, test } from 'bun:test';
import {
  isTrackableSize,
  isTrackableVariant,
  normalizeVariantSizes,
  summarizeRangeHistory,
} from './price-range-history';

function listed(size: string, sizeType: string | null = 'us m') {
  return { size, sizeType, price: 100, variantId: `v-${size}` };
}

describe('isTrackableSize', () => {
  test('accepts plain US sizes', () => {
    expect(['4', '10', '10.5', '14', '18'].every(isTrackableSize)).toBe(true);
  });

  test('rejects labeled and other sizes', () => {
    expect(['5Y', '3.5Y', '8W', '10.5W', 'OS', '', '0', '10.25', '120'].some(isTrackableSize)).toBe(
      false,
    );
  });
});

describe('isTrackableVariant', () => {
  test('needs a plain size in a known size system', () => {
    const [mens, womens, toddler] = normalizeVariantSizes([
      listed('10'),
      listed('8W', 'us w'),
      listed('5C', 'us'),
    ]);

    expect(isTrackableVariant(mens)).toBe(true);
    expect(isTrackableVariant(womens)).toBe(true);
    expect(isTrackableVariant(toddler)).toBe(false);
  });
});

describe('normalizeVariantSizes', () => {
  test('splits labels into a plain size and its size system', () => {
    expect(
      normalizeVariantSizes([
        listed('10'),
        listed('10.5', null),
        listed('11.5W', 'us w'),
        listed('5.5Y', 'us'),
        listed('5C', 'us'),
      ]).map(({ size, sizeSystem }) => [size, sizeSystem]),
    ).toEqual([
      ['10', 'mens'],
      ['10.5', 'mens'],
      ['11.5', 'womens'],
      ['5.5', 'youth'],
      ['5C', null],
    ]);
  });

  test('reads women\'s sizes cached with their "W" already dropped', () => {
    expect(normalizeVariantSizes([listed('13', 'US W')])[0]).toMatchObject({
      size: '13',
      sizeSystem: 'womens',
    });
  });

  test('keeps the size system of variants that already have one', () => {
    const normalized = { ...listed('5'), sizeType: 'us', sizeSystem: 'youth' as const };

    expect(normalizeVariantSizes([normalized])).toEqual([normalized]);
    expect(normalizeVariantSizes(normalizeVariantSizes([listed('5Y', 'us')]))).toEqual(
      normalizeVariantSizes([listed('5Y', 'us')]),
    );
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
