import { describe, expect, test } from 'bun:test';
import {
  type AnalyticsGrail,
  type AnalyticsSnapshot,
  type AnalyticsSneaker,
  buildAnalytics,
  buildAuthenticityBreakdown,
  buildBrandBreakdown,
  buildConditionBreakdown,
  buildCostPerWear,
  buildGrailListCost,
  buildLocationBreakdown,
  buildMostWorn,
  buildPortfolioEvents,
  buildPortfolioValue,
  buildRealized,
  buildSizeBreakdown,
  buildWearsByMonth,
  createPriceLookup,
} from './analytics';

function sneaker(overrides: Partial<AnalyticsSneaker> = {}): AnalyticsSneaker {
  return {
    id: 's1',
    brand: 'Nike',
    model: 'Air Max 1',
    nickname: null,
    condition: 'deadstock',
    size: '10.0',
    sizeSystem: 'mens',
    sku: 'SKU-1',
    catalogSource: 'kicksdb:stockx',
    purchaseDate: null,
    ...overrides,
  };
}

function snapshot(date: string, price: string, overrides: Partial<AnalyticsSnapshot> = {}) {
  return {
    catalogSource: 'kicksdb:stockx',
    sku: 'SKU-1',
    size: '10.0',
    sizeSystem: 'mens' as const,
    snapshotDate: date,
    price,
    ...overrides,
  };
}

describe('buildPortfolioEvents', () => {
  const snapshots = [snapshot('2026-06-01', '100.00'), snapshot('2026-08-01', '100.00')];

  test('lists purchases and departures by date, grouping pairs on the same day', () => {
    const sneakers = [
      sneaker({ id: 'a', model: 'Zoom', purchaseDate: '2026-07-08' }),
      sneaker({ id: 'b', model: 'Air Max', purchaseDate: '2026-07-08' }),
      sneaker({ id: 'c', nickname: 'Reds', purchaseDate: '2026-06-01', departedOn: '2026-07-20' }),
    ];

    expect(buildPortfolioEvents(sneakers, snapshots)).toEqual([
      { date: '2026-06-01', type: 'added', pairs: [{ model: 'Air Max 1', colorway: 'Reds' }] },
      {
        date: '2026-07-08',
        type: 'added',
        pairs: [
          { model: 'Air Max', colorway: null },
          { model: 'Zoom', colorway: null },
        ],
      },
      { date: '2026-07-20', type: 'removed', pairs: [{ model: 'Air Max 1', colorway: 'Reds' }] },
    ]);
  });

  test('skips pairs without a catalog link or without price history', () => {
    expect(
      buildPortfolioEvents([sneaker({ sku: null, purchaseDate: '2026-07-08' })], snapshots),
    ).toEqual([]);
    expect(buildPortfolioEvents([sneaker({ purchaseDate: '2026-07-08' })], [])).toEqual([]);
  });

  test('skips dates outside the price history', () => {
    const sneakers = [
      sneaker({ purchaseDate: '2025-01-01' }),
      sneaker({ id: 's2', purchaseDate: '2026-09-01' }),
    ];

    expect(buildPortfolioEvents(sneakers, snapshots)).toEqual([]);
  });
});

describe('buildPortfolioValue', () => {
  test('drops a pair from the total on its departure date', () => {
    const sneakers = [sneaker(), sneaker({ id: 's2', departedOn: '2026-07-04' })];
    const snapshots = [snapshot('2026-07-01', '100.00'), snapshot('2026-07-08', '100.00')];

    expect(buildPortfolioValue(sneakers, snapshots)).toEqual([
      { date: '2026-07-01', value: 200, pairs: 2 },
      { date: '2026-07-04', value: 100, pairs: 1 },
      { date: '2026-07-08', value: 100, pairs: 1 },
    ]);
  });

  test('adds a point on a purchase date between snapshots', () => {
    const sneakers = [sneaker(), sneaker({ id: 's2', purchaseDate: '2026-07-04' })];
    const snapshots = [snapshot('2026-07-01', '100.00'), snapshot('2026-07-08', '100.00')];

    expect(buildPortfolioValue(sneakers, snapshots)).toEqual([
      { date: '2026-07-01', value: 100, pairs: 1 },
      { date: '2026-07-04', value: 200, pairs: 2 },
      { date: '2026-07-08', value: 200, pairs: 2 },
    ]);
  });

  test('sums the latest known price of each pair per date', () => {
    const sneakers = [sneaker(), sneaker({ id: 's2', sku: 'SKU-2' })];
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-08', '110.00'),
      snapshot('2026-07-08', '200.00', { sku: 'SKU-2' }),
      snapshot('2026-07-15', '120.00'),
    ];

    expect(buildPortfolioValue(sneakers, snapshots)).toEqual([
      { date: '2026-07-01', value: 100, pairs: 1 },
      { date: '2026-07-08', value: 310, pairs: 2 },
      // SKU-2 has no snapshot on the 15th, so its last price carries forward.
      { date: '2026-07-15', value: 320, pairs: 2 },
    ]);
  });

  test('ignores snapshots before the purchase date', () => {
    const sneakers = [sneaker({ purchaseDate: '2026-07-08' })];
    const snapshots = [snapshot('2026-07-01', '100.00'), snapshot('2026-07-08', '110.00')];

    expect(buildPortfolioValue(sneakers, snapshots)).toEqual([
      { date: '2026-07-08', value: 110, pairs: 1 },
    ]);
  });

  test('skips pairs without a catalog link and matches sizes numerically', () => {
    const sneakers = [sneaker({ size: '10' }), sneaker({ id: 's2', sku: null })];

    expect(buildPortfolioValue(sneakers, [snapshot('2026-07-01', '100.00')])).toEqual([
      { date: '2026-07-01', value: 100, pairs: 1 },
    ]);
  });

  test('counts two copies of the same pair twice', () => {
    const sneakers = [sneaker(), sneaker({ id: 's2' })];

    expect(buildPortfolioValue(sneakers, [snapshot('2026-07-01', '100.00')])).toEqual([
      { date: '2026-07-01', value: 200, pairs: 2 },
    ]);
  });

  test('returns an empty series with no snapshots', () => {
    expect(buildPortfolioValue([sneaker()], [])).toEqual([]);
  });
});

function grail(overrides: Partial<AnalyticsGrail> = {}): AnalyticsGrail {
  return {
    catalogSource: 'kicksdb:stockx',
    sku: 'SKU-1',
    targetSize: '10.0',
    targetSizeSystem: 'mens',
    ...overrides,
  };
}

describe('buildGrailListCost', () => {
  test('sums the latest known price of each grail per date', () => {
    const grails = [grail(), grail({ sku: 'SKU-2', targetSize: '9.5' })];
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-08', '200.00', { sku: 'SKU-2', size: '9.5' }),
      snapshot('2026-07-15', '90.00'),
    ];

    expect(buildGrailListCost(grails, snapshots)).toEqual([
      { date: '2026-07-01', confirmed: 100, low: 100, high: 100 },
      { date: '2026-07-08', confirmed: 300, low: 300, high: 300 },
      { date: '2026-07-15', confirmed: 290, low: 290, high: 290 },
    ]);
  });

  test('uses the snapshots for the grail size only', () => {
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-01', '400.00', { size: '12.0' }),
    ];

    expect(buildGrailListCost([grail()], snapshots)).toEqual([
      { date: '2026-07-01', confirmed: 100, low: 100, high: 100 },
    ]);
  });

  test("uses the snapshots for the grail's size system only", () => {
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-01', '300.00', { sizeSystem: 'womens' }),
    ];

    expect(buildGrailListCost([grail({ targetSizeSystem: 'womens' })], snapshots)).toEqual([
      { date: '2026-07-01', confirmed: 300, low: 300, high: 300 },
    ]);
  });

  test("spans a grail with no size across its product's main size system only", () => {
    const snapshots = [
      snapshot('2026-07-01', '150.00', { size: '9.0' }),
      snapshot('2026-07-01', '220.00', { size: '11.0' }),
      snapshot('2026-07-01', '90.00', { size: '5.0', sizeSystem: 'youth' }),
      snapshot('2026-07-01', '400.00', { size: '8.0', sizeSystem: 'womens' }),
      snapshot('2026-07-01', '500.00', { sku: 'SKU-W', size: '8.0', sizeSystem: 'womens' }),
      snapshot('2026-07-01', '450.00', { sku: 'SKU-W', size: '9.0', sizeSystem: 'womens' }),
    ];

    expect(
      buildGrailListCost(
        [grail({ targetSize: null }), grail({ sku: 'SKU-W', targetSize: null })],
        snapshots,
      ),
    ).toEqual([{ date: '2026-07-01', confirmed: null, low: 600, high: 720 }]);
  });

  test('spans a grail with no size from its cheapest to its priciest size', () => {
    const snapshots = [
      snapshot('2026-07-01', '180.00', { size: '9.0' }),
      snapshot('2026-07-01', '150.00', { size: '10.0' }),
      snapshot('2026-07-01', '220.00', { size: '11.0' }),
      snapshot('2026-07-08', '170.00', { size: '9.0' }),
      snapshot('2026-07-08', '210.00', { size: '11.0' }),
      // Only one of three sizes on this date: too narrow to count as the product's range.
      snapshot('2026-07-10', '90.00', { size: '9.0' }),
    ];

    expect(buildGrailListCost([grail({ targetSize: null })], snapshots)).toEqual([
      { date: '2026-07-01', confirmed: null, low: 150, high: 220 },
      { date: '2026-07-08', confirmed: null, low: 170, high: 210 },
    ]);
  });

  test('adds sized grails to the confirmed total and both ends of the range', () => {
    const snapshots = [
      snapshot('2026-07-01', '150.00', { sku: 'SKU-2', size: '9.0' }),
      snapshot('2026-07-01', '220.00', { sku: 'SKU-2', size: '11.0' }),
      snapshot('2026-07-01', '100.00'),
    ];

    expect(
      buildGrailListCost([grail(), grail({ sku: 'SKU-2', targetSize: null })], snapshots),
    ).toEqual([{ date: '2026-07-01', confirmed: 100, low: 250, high: 320 }]);
  });

  test('carries the confirmed total forward to dates only unsized grails have', () => {
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-01', '150.00', { sku: 'SKU-2', size: '9.0' }),
      snapshot('2026-07-01', '220.00', { sku: 'SKU-2', size: '11.0' }),
      snapshot('2026-07-08', '160.00', { sku: 'SKU-2', size: '9.0' }),
      snapshot('2026-07-08', '230.00', { sku: 'SKU-2', size: '11.0' }),
    ];

    expect(
      buildGrailListCost([grail(), grail({ sku: 'SKU-2', targetSize: null })], snapshots),
    ).toEqual([
      { date: '2026-07-01', confirmed: 100, low: 250, high: 320 },
      { date: '2026-07-08', confirmed: 100, low: 260, high: 330 },
    ]);
  });

  test('leaves out grails without a catalog link', () => {
    const snapshots = [snapshot('2026-07-01', '100.00')];

    expect(
      buildGrailListCost([grail({ catalogSource: null }), grail({ sku: null })], snapshots),
    ).toEqual([]);
  });
});

describe('buildWearsByMonth', () => {
  test('fills empty months and drops wears outside the window', () => {
    const result = buildWearsByMonth(
      [
        { sneakerId: 'a', wornOn: '2026-11-02' },
        { sneakerId: 'a', wornOn: '2026-11-09' },
        { sneakerId: 'b', wornOn: '2026-09-15' },
        { sneakerId: 'b', wornOn: '2025-01-15' },
      ],
      new Date('2026-11-10T12:00:00Z'),
      3,
    );

    expect(result).toEqual([
      { month: '2026-09', count: 1 },
      { month: '2026-10', count: 0 },
      { month: '2026-11', count: 2 },
    ]);
  });

  test('spans a year boundary', () => {
    const result = buildWearsByMonth([], new Date('2026-01-20T00:00:00Z'), 3);

    expect(result.map((point) => point.month)).toEqual(['2025-11', '2025-12', '2026-01']);
  });
});

describe('buildMostWorn', () => {
  test('ranks pairs by wear count using nickname when set', () => {
    const sneakers = [
      sneaker({ id: 'a', model: 'Zeta' }),
      sneaker({ id: 'b', model: 'Beta', nickname: 'Chicago' }),
      sneaker({ id: 'c', model: 'Gamma' }),
    ];
    const wears = [
      { sneakerId: 'a', wornOn: '2026-11-01' },
      { sneakerId: 'b', wornOn: '2026-11-01' },
      { sneakerId: 'b', wornOn: '2026-11-02' },
      { sneakerId: 'gone', wornOn: '2026-11-02' },
    ];

    expect(buildMostWorn(wears, sneakers, 2)).toEqual([
      { sneakerId: 'b', name: 'Chicago', count: 2 },
      { sneakerId: 'a', name: 'Zeta', count: 1 },
    ]);
  });
});

describe('buildCostPerWear', () => {
  const sneakers = [
    sneaker({ id: 'a', model: 'Alpha', purchasePrice: '100' }),
    sneaker({ id: 'b', model: 'Beta', purchasePrice: '90' }),
    sneaker({ id: 'c', model: 'Gamma', purchasePrice: null }),
    sneaker({ id: 'd', model: 'Delta', purchasePrice: '50' }),
  ];
  const wears = [
    { sneakerId: 'a', wornOn: '2026-11-01' },
    { sneakerId: 'b', wornOn: '2026-11-01' },
    { sneakerId: 'b', wornOn: '2026-11-02' },
    { sneakerId: 'b', wornOn: '2026-11-03' },
    { sneakerId: 'c', wornOn: '2026-11-01' },
  ];

  test('ranks pairs with a price and wears, lowest first for best', () => {
    const result = buildCostPerWear(wears, sneakers, 5);

    expect(result.best.map((entry) => [entry.sneakerId, entry.costPerWear])).toEqual([
      ['b', 30],
      ['a', 100],
    ]);
    expect(result.worst.map((entry) => entry.sneakerId)).toEqual(['a', 'b']);
  });

  test('averages total paid over total wears', () => {
    expect(buildCostPerWear(wears, sneakers).average).toBe(47.5);
  });

  test('returns empty lists when nothing qualifies', () => {
    expect(buildCostPerWear([], sneakers)).toEqual({ average: null, best: [], worst: [] });
  });

  test('is included in buildAnalytics for active pairs only', () => {
    const retired = sneaker({
      id: 'r',
      purchasePrice: '10',
      departureType: 'sold',
      departedOn: '2026-10-01',
    });
    const result = buildAnalytics({
      sneakers: [...sneakers, retired],
      grails: [],
      snapshots: [],
      wears: [...wears, { sneakerId: 'r', wornOn: '2026-09-01' }],
      now: new Date('2026-11-11T00:00:00Z'),
    });

    expect(result.costPerWear.best.map((entry) => entry.sneakerId)).toEqual(['b', 'a']);
  });
});

describe('breakdowns', () => {
  test('counts sizes per size system and groups the rest into Other', () => {
    const sneakers = [
      sneaker({ id: '1', size: '10' }),
      sneaker({ id: '2', size: '10.0' }),
      sneaker({ id: '3', size: '10', sizeSystem: 'womens' }),
      sneaker({ id: '4', size: '9' }),
      sneaker({ id: '5', size: '11' }),
    ];

    expect(buildSizeBreakdown(sneakers, 2)).toEqual([
      { size: '10', sizeSystem: 'mens', count: 2 },
      { size: '9', sizeSystem: 'mens', count: 1 },
      { size: null, sizeSystem: null, count: 2 },
    ]);
    expect(buildSizeBreakdown(sneakers)).toHaveLength(4);
    expect(buildSizeBreakdown([])).toEqual([]);
  });

  test('groups brands beyond the limit into Other', () => {
    const sneakers = [
      sneaker({ id: '1', brand: 'Nike' }),
      sneaker({ id: '2', brand: 'Nike' }),
      sneaker({ id: '3', brand: 'adidas' }),
      sneaker({ id: '4', brand: 'Puma' }),
      sneaker({ id: '5', brand: 'Asics' }),
    ];

    expect(buildBrandBreakdown(sneakers, 2)).toEqual([
      { label: 'Nike', count: 2 },
      { label: 'adidas', count: 1 },
      { label: 'Other', count: 2 },
    ]);
  });

  test('lists conditions in order and omits empty ones', () => {
    const sneakers = [
      sneaker({ id: '1', condition: 'worn' }),
      sneaker({ id: '2', condition: 'deadstock' }),
      sneaker({ id: '3', condition: 'worn' }),
    ];

    expect(buildConditionBreakdown(sneakers)).toEqual([
      { condition: 'deadstock', count: 1 },
      { condition: 'worn', count: 2 },
    ]);
  });
});

describe('buildAnalytics grail counts', () => {
  test('counts grails that can be tracked', () => {
    const result = buildAnalytics({
      sneakers: [],
      grails: [grail(), grail({ targetSize: null }), grail({ catalogSource: null })],
      snapshots: [snapshot('2026-07-01', '100.00')],
      wears: [],
      now: new Date('2026-07-02T00:00:00Z'),
    });

    expect(result.trackedGrails).toBe(2);
    expect(result.totalGrails).toBe(3);
    // The sized grail and the unsized one (its only size, so low and high match).
    expect(result.grailListCost).toEqual([
      { date: '2026-07-01', confirmed: 100, low: 200, high: 200 },
    ]);
  });
});

describe('buildAnalytics', () => {
  test('reports tracked and total pairs', () => {
    const result = buildAnalytics({
      sneakers: [sneaker(), sneaker({ id: 's2', sku: null, catalogSource: null })],
      grails: [],
      snapshots: [],
      wears: [],
      now: new Date('2026-11-10T00:00:00Z'),
    });

    expect(result.trackedPairs).toBe(1);
    expect(result.totalPairs).toBe(2);
    expect(result.wearsByMonth).toHaveLength(12);
  });
});

describe('buildLocationBreakdown', () => {
  const closet = { id: 'l1', name: 'Closet' };
  const garage = { id: 'l2', name: 'Garage' };
  const attic = { id: 'l3', name: 'Attic' };

  test('counts pairs per location, largest first, with unplaced pairs last', () => {
    const result = buildLocationBreakdown([
      sneaker({ location: null }),
      sneaker({ location: null }),
      sneaker({ location: null }),
      sneaker({ location: closet }),
      sneaker({ location: garage }),
      sneaker({ location: garage }),
      sneaker({ location: attic }),
    ]);

    expect(result).toEqual([
      { type: 'location', name: 'Garage', count: 2 },
      { type: 'location', name: 'Attic', count: 1 },
      { type: 'location', name: 'Closet', count: 1 },
      { type: 'none', name: null, count: 3 },
    ]);
  });

  test('groups locations past the limit', () => {
    const result = buildLocationBreakdown(
      [closet, closet, garage, attic].map((location) => sneaker({ location })),
      1,
    );

    expect(result).toEqual([
      { type: 'location', name: 'Closet', count: 2 },
      { type: 'other', name: null, count: 2 },
    ]);
  });

  test('is empty when no pair has a location', () => {
    expect(buildLocationBreakdown([sneaker(), sneaker({ location: null })])).toEqual([]);
  });
});

describe('retired pairs', () => {
  test('portfolio value keeps a pair until its departure date and drops it from that date', () => {
    const sneakers = [
      sneaker({ departureType: 'sold', departedOn: '2026-07-08' }),
      sneaker({ id: 's2', sku: 'SKU-2' }),
    ];
    const snapshots = [
      snapshot('2026-07-01', '100.00'),
      snapshot('2026-07-08', '110.00'),
      snapshot('2026-07-15', '120.00'),
      snapshot('2026-07-01', '200.00', { sku: 'SKU-2' }),
      snapshot('2026-07-15', '210.00', { sku: 'SKU-2' }),
    ];

    expect(buildPortfolioValue(sneakers, snapshots)).toEqual([
      { date: '2026-07-01', value: 300, pairs: 2 },
      { date: '2026-07-08', value: 200, pairs: 1 },
      { date: '2026-07-15', value: 210, pairs: 1 },
    ]);
  });

  test('buildRealized totals sold pairs and leaves other departures out', () => {
    const result = buildRealized([
      sneaker({
        id: 'a',
        model: 'Dunk',
        departureType: 'sold',
        departedOn: '2026-03-01',
        salePrice: '250.00',
        purchasePrice: '180.00',
      }),
      sneaker({
        id: 'b',
        model: 'Jordan 1',
        departureType: 'sold',
        departedOn: '2026-05-01',
        salePrice: '150.00',
        purchasePrice: '200.00',
      }),
      sneaker({ id: 'c', departureType: 'gifted', departedOn: '2026-06-01' }),
      sneaker({
        id: 'd',
        departureType: 'traded',
        departedOn: '2026-06-02',
        salePrice: '90.00',
        purchasePrice: '60.00',
      }),
      sneaker({ id: 'e' }),
    ]);

    expect(result.soldCount).toBe(2);
    expect(result.totalGainLoss).toBe(20);
    expect(result.sales.map((sale) => [sale.name, sale.gainLoss])).toEqual([
      ['Jordan 1', -50],
      ['Dunk', 70],
    ]);
  });

  test('buildRealized lists a sold pair with no purchase price but skips it in the total', () => {
    const result = buildRealized([
      sneaker({ id: 'a', departureType: 'sold', departedOn: '2026-03-01', salePrice: '250.00' }),
    ]);

    expect(result.soldCount).toBe(1);
    expect(result.sales[0]).toMatchObject({ purchasePrice: null, gainLoss: null });
    expect(result.totalGainLoss).toBeNull();
  });

  test('buildRealized is empty when nothing was sold', () => {
    expect(buildRealized([sneaker()])).toEqual({ totalGainLoss: null, soldCount: 0, sales: [] });
  });

  test('buildAnalytics counts only active pairs outside the value history and realized figures', () => {
    const analytics = buildAnalytics({
      sneakers: [
        sneaker({ id: 'a', brand: 'Nike' }),
        sneaker({
          id: 'b',
          brand: 'Adidas',
          sku: 'SKU-2',
          departureType: 'sold',
          departedOn: '2026-07-08',
          salePrice: '300.00',
          purchasePrice: '250.00',
        }),
      ],
      grails: [],
      snapshots: [
        snapshot('2026-07-01', '100.00'),
        snapshot('2026-07-01', '280.00', { sku: 'SKU-2' }),
      ],
      wears: [
        { sneakerId: 'a', wornOn: '2026-07-02' },
        { sneakerId: 'b', wornOn: '2026-07-03' },
      ],
      now: new Date('2026-07-10T00:00:00Z'),
    });

    expect(analytics.totalPairs).toBe(1);
    expect(analytics.trackedPairs).toBe(1);
    expect(analytics.brands).toEqual([{ label: 'Nike', count: 1 }]);
    expect(analytics.mostWorn.map((entry) => entry.sneakerId)).toEqual(['a']);
    expect(analytics.portfolioValue).toEqual([{ date: '2026-07-01', value: 380, pairs: 2 }]);
    expect(analytics.wearsByMonth.at(-1)).toEqual({ month: '2026-07', count: 2 });
    expect(analytics.realized.totalGainLoss).toBe(50);
  });
});

describe('reps', () => {
  const rep = sneaker({ id: 's2', isReplica: true });
  const snapshots = [snapshot('2026-07-01', '100.00')];
  const now = new Date('2026-11-10T00:00:00Z');

  test('leave reps out of the portfolio value, even with snapshots for their SKU', () => {
    expect(buildPortfolioValue([sneaker(), rep], snapshots)).toEqual([
      { date: '2026-07-01', value: 100, pairs: 1 },
    ]);
    expect(buildPortfolioValue([rep], snapshots)).toEqual([]);
  });

  test('give a rep no price in the monthly summary lookup', () => {
    const priceOn = createPriceLookup(snapshots);

    expect(priceOn(sneaker(), '2026-07-02')).toBe(100);
    expect(priceOn(rep, '2026-07-02')).toBeNull();
  });

  test('count reps in total pairs but not in tracked pairs', () => {
    const result = buildAnalytics({
      sneakers: [sneaker(), rep],
      grails: [],
      snapshots,
      wears: [],
      now,
    });

    expect(result.trackedPairs).toBe(1);
    expect(result.totalPairs).toBe(2);
  });

  test('count authentic pairs and reps', () => {
    expect(buildAuthenticityBreakdown([sneaker(), rep, sneaker({ id: 's3' })])).toEqual({
      authentic: 2,
      replica: 1,
    });
    expect(buildAuthenticityBreakdown([])).toEqual({ authentic: 0, replica: 0 });
  });

  test('give the authenticity breakdown only when rep tracking is on, for pairs in the vault', () => {
    const retiredRep = sneaker({
      id: 's3',
      isReplica: true,
      departureType: 'gifted',
      departedOn: '2026-08-01',
    });
    const input = { sneakers: [sneaker(), rep, retiredRep], grails: [], snapshots, wears: [], now };

    expect(buildAnalytics(input).authenticity).toBeNull();
    expect(buildAnalytics({ ...input, replicasEnabled: false }).authenticity).toBeNull();
    expect(buildAnalytics({ ...input, replicasEnabled: true }).authenticity).toEqual({
      authentic: 1,
      replica: 1,
    });
  });
});
