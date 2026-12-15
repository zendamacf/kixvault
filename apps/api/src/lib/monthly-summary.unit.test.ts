import { describe, expect, mock, test } from 'bun:test';

mock.module('./env', () => ({
  env: { databaseUrl: 'postgresql://example.com/db', port: 3000, isProduction: false },
}));
mock.module('./db', () => ({ db: {} }));

const { createPriceLookup } = await import('./analytics');
const { buildMonthlySummary, monthsBetween, previousMonth, summaryMonthsForPairs } = await import(
  './monthly-summary'
);
type SummarySneaker = import('./monthly-summary').SummarySneaker;

function id(n: number) {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
}

function pair(n: number, overrides: Partial<SummarySneaker> = {}): SummarySneaker {
  return {
    id: id(n),
    brand: 'Nike',
    model: `Model ${n}`,
    nickname: null,
    condition: 'worn',
    size: '10',
    sku: `SKU-${n}`,
    catalogSource: 'stockx',
    purchaseDate: null,
    departureType: null,
    departedOn: null,
    addedOn: '2026-01-10',
    ...overrides,
  };
}

function snapshot(n: number, snapshotDate: string, price: number) {
  return {
    catalogSource: 'stockx',
    sku: `SKU-${n}`,
    size: '10',
    snapshotDate,
    price: String(price),
  };
}

const noPrices = createPriceLookup([]);

describe('month helpers', () => {
  test('monthsBetween crosses years', () => {
    expect(monthsBetween('2025-11', '2026-02')).toEqual([
      '2025-11',
      '2025-12',
      '2026-01',
      '2026-02',
    ]);
    expect(monthsBetween('2026-03', '2026-02')).toEqual([]);
  });

  test('previousMonth handles January', () => {
    expect(previousMonth(new Date('2026-01-01T06:00:00Z'))).toBe('2025-12');
  });

  test('summaryMonthsForPairs starts at the first added pair', () => {
    expect(summaryMonthsForPairs([pair(1, { addedOn: '2026-09-30' })], '2026-11')).toEqual([
      '2026-09',
      '2026-10',
      '2026-11',
    ]);
    expect(summaryMonthsForPairs([], '2026-11')).toEqual([]);
  });
});

describe('buildMonthlySummary', () => {
  test('returns null when no pair was in the vault during the month', () => {
    const pairs = [
      pair(1, { addedOn: '2026-12-01' }),
      pair(2, { addedOn: '2026-01-01', departedOn: '2026-10-31', departureType: 'sold' }),
    ];
    expect(buildMonthlySummary('2026-11', pairs, [], noPrices)).toBeNull();
  });

  test('splits value into held change, added value and retired value', () => {
    const pairs = [
      pair(1, { addedOn: '2026-01-01' }),
      pair(2, { addedOn: '2026-11-15' }),
      pair(3, { addedOn: '2026-01-01', departedOn: '2026-11-20', departureType: 'sold' }),
    ];
    const priceOn = createPriceLookup([
      snapshot(1, '2026-10-25', 200),
      snapshot(1, '2026-11-29', 180),
      snapshot(2, '2026-11-22', 300),
      snapshot(3, '2026-10-02', 140),
      snapshot(3, '2026-11-15', 120),
    ]);

    const summary = buildMonthlySummary('2026-11', pairs, [], priceOn);

    // 340 at the start + -20 held change + 300 added - 140 retired (at its start price) = 480.
    expect(summary?.marketValue).toEqual({
      start: 340,
      end: 480,
      heldChange: -20,
      heldChangeFraction: -0.1,
      addedValue: 300,
      retiredValue: 120,
      retiredStartValue: 140,
    });
    expect(summary?.pairsInVault).toBe(3);
    expect(summary?.added.map((item) => item.sneakerId)).toEqual([id(2)]);
    expect(summary?.retired).toEqual([{ sneakerId: id(3), label: 'Nike Model 3' }]);
  });

  test('uses null values when no pair has a price', () => {
    const summary = buildMonthlySummary('2026-11', [pair(1)], [], noPrices);
    expect(summary?.marketValue).toEqual({
      start: null,
      end: null,
      heldChange: null,
      heldChangeFraction: null,
      addedValue: null,
      retiredValue: null,
      retiredStartValue: null,
    });
  });

  test('counts wears in the month, pairs worn and the top 5', () => {
    const pairs = Array.from({ length: 7 }, (_, index) => pair(index + 1));
    const wears = [
      ...[1, 1, 1, 2, 2, 3, 4, 5, 6, 7].map((n, day) => ({
        sneakerId: id(n),
        wornOn: `2026-11-${String(day + 1).padStart(2, '0')}`,
      })),
      { sneakerId: id(7), wornOn: '2026-10-31' },
      { sneakerId: id(7), wornOn: '2026-12-01' },
    ];

    const summary = buildMonthlySummary('2026-11', pairs, wears, noPrices);

    expect(summary?.wears).toBe(10);
    expect(summary?.pairsWorn).toBe(7);
    expect(summary?.mostWorn).toHaveLength(5);
    expect(summary?.mostWorn.slice(0, 2)).toEqual([
      { sneakerId: id(1), label: 'Nike Model 1', count: 3 },
      { sneakerId: id(2), label: 'Nike Model 2', count: 2 },
    ]);
    // Ties sort by name.
    expect(summary?.mostWorn.slice(2).map((item) => item.label)).toEqual([
      'Nike Model 3',
      'Nike Model 4',
      'Nike Model 5',
    ]);
  });

  test('counts wears per day and in the month before', () => {
    const wears = [
      { sneakerId: id(1), wornOn: '2026-10-31' },
      { sneakerId: id(1), wornOn: '2026-11-01' },
      { sneakerId: id(1), wornOn: '2026-11-01' },
      { sneakerId: id(1), wornOn: '2026-11-30' },
    ];

    const summary = buildMonthlySummary('2026-11', [pair(1)], wears, noPrices);

    expect(summary?.dailyWears).toHaveLength(30);
    expect(summary?.dailyWears[0]).toBe(2);
    expect(summary?.dailyWears[29]).toBe(1);
    expect(summary?.previousWears).toBe(1);
  });

  test('has no wears for the month before when no pair was in the vault then', () => {
    const summary = buildMonthlySummary(
      '2026-11',
      [pair(1, { addedOn: '2026-11-05' })],
      [],
      noPrices,
    );
    expect(summary?.previousWears).toBeNull();
  });
});
