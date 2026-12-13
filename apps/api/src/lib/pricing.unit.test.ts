import { describe, expect, mock, test } from 'bun:test';
import type { SizeSystem } from '@kixvault/shared';

mock.module('./env', () => ({
  env: {
    databaseUrl: 'postgresql://example.com/db',
    kicksdbApiKey: 'KICKS-test-key',
    port: 3000,
    isProduction: false,
  },
}));

import type { StockXProduct } from '@kicksdb/sdk';

const {
  computeGainLoss,
  computePriceRange,
  extractVariantPrices,
  getMarketPriceForSneaker,
  getMarketPricesForSneakers,
  getPriceSnapshotsForSneaker,
  normalizeMarketPrice,
} = await import('./pricing');
const { loadSnapshotsForItems } = await import('./price-snapshots');

const stockxProductWithPrices = {
  slug: 'air-jordan-1-chicago',
  sku: 'DZ5485-612',
  variants: [
    {
      id: 'variant-10',
      size: '10',
      size_type: 'us m',
      prices: [{ price: 250, type: 'standard' }],
    },
    {
      id: 'variant-10-5',
      size: '10.5',
      size_type: 'us m',
      prices: [{ price: 255, type: 'standard' }],
    },
    {
      id: 'variant-11',
      size: '11',
      size_type: 'us m',
      prices: [{ price: 0, type: 'standard' }],
      lowest_ask: 0,
    },
  ],
} as StockXProduct;

describe('normalizeMarketPrice', () => {
  test('treats zero and non-positive prices as missing', () => {
    expect(normalizeMarketPrice(250)).toBe(250);
    expect(normalizeMarketPrice(0)).toBeNull();
    expect(normalizeMarketPrice(-1)).toBeNull();
    expect(normalizeMarketPrice(null)).toBeNull();
  });
});

describe('extractVariantPrices', () => {
  test('extracts standard prices from variants', () => {
    expect(extractVariantPrices(stockxProductWithPrices)).toEqual([
      {
        size: '10',
        sizeType: 'us m',
        sizeSystem: 'mens',
        price: 250,
        variantId: 'variant-10',
      },
      {
        size: '10.5',
        sizeType: 'us m',
        sizeSystem: 'mens',
        price: 255,
        variantId: 'variant-10-5',
      },
    ]);
  });

  test('omits variants with a $0 StockX price', () => {
    expect(
      extractVariantPrices(stockxProductWithPrices).map((variant) => variant.size),
    ).not.toContain('11');
  });

  test("lists women's and youth sizes as plain sizes in their size system", () => {
    const unisex = {
      sku: 'DZ5485-612',
      variants: [
        {
          id: 'variant-10',
          size: '10',
          size_type: 'us m',
          prices: [{ price: 250, type: 'standard' }],
        },
        {
          id: 'variant-13w',
          size: '13W',
          size_type: 'us w',
          prices: [{ price: 450, type: 'standard' }],
        },
        {
          id: 'variant-5y',
          size: '5Y',
          size_type: 'us',
          prices: [{ price: 150, type: 'standard' }],
        },
      ],
    } as StockXProduct;

    expect(extractVariantPrices(unisex)).toEqual([
      { size: '10', sizeType: 'us m', sizeSystem: 'mens', price: 250, variantId: 'variant-10' },
      { size: '13', sizeType: 'us w', sizeSystem: 'womens', price: 450, variantId: 'variant-13w' },
      { size: '5', sizeType: 'us', sizeSystem: 'youth', price: 150, variantId: 'variant-5y' },
    ]);
  });
});

describe('getMarketPriceForSneaker', () => {
  const setAt = new Date('2026-12-10T00:00:00.000Z');
  const catalogPrice = {
    price: 250,
    pricedAt: new Date('2026-12-07T00:00:00.000Z'),
    currency: 'USD',
    source: 'catalog' as const,
  };
  const prices = new Map([['kicksdb:stockx:SKU-1:mens:10', catalogPrice]]);
  const pair = {
    catalogSource: 'kicksdb:stockx',
    sku: 'SKU-1',
    size: '10',
    sizeSystem: 'mens' as const,
  };

  test('prefers the catalog price over a manual value', () => {
    expect(
      getMarketPriceForSneaker(
        { ...pair, manualMarketValue: '170.00', manualMarketValueSetAt: setAt },
        prices,
      ),
    ).toBe(catalogPrice);
  });

  test('falls back to the manual value, also for pairs without a catalog link', () => {
    const manual = { price: 170, pricedAt: setAt, currency: 'USD', source: 'manual' };

    expect(
      getMarketPriceForSneaker(
        { ...pair, size: '12', manualMarketValue: '170.00', manualMarketValueSetAt: setAt },
        prices,
      ),
    ).toEqual(manual);
    expect(
      getMarketPriceForSneaker(
        {
          catalogSource: null,
          sku: null,
          size: '9',
          sizeSystem: 'mens',
          manualMarketValue: '170.00',
          manualMarketValueSetAt: setAt,
        },
        prices,
      ),
    ).toEqual(manual);
  });

  test('returns null without a catalog price or manual value', () => {
    expect(getMarketPriceForSneaker({ ...pair, size: '12' }, prices)).toBeNull();
  });

  test('does not use the price of the same size in another size system', () => {
    expect(getMarketPriceForSneaker({ ...pair, sizeSystem: 'womens' }, prices)).toBeNull();
  });

  test('returns null for a rep, even with a catalog price and a manual value', () => {
    expect(
      getMarketPriceForSneaker(
        {
          ...pair,
          isReplica: true,
          manualMarketValue: '170.00',
          manualMarketValueSetAt: setAt,
        },
        prices,
      ),
    ).toBeNull();
  });
});

describe('reps and price lookups', () => {
  const rep = {
    catalogSource: 'kicksdb:stockx',
    sku: 'SKU-1',
    size: '10',
    sizeSystem: 'mens' as const,
    isReplica: true,
  };

  // Each lookup returns before it reaches the database, so no database is needed here.
  test('loads no market prices for reps', async () => {
    expect(await getMarketPricesForSneakers([rep])).toEqual(new Map());
  });

  test('loads no price history for a rep', async () => {
    expect(await getPriceSnapshotsForSneaker(rep)).toEqual([]);
  });

  test('loads no snapshots for reps', async () => {
    expect(await loadSnapshotsForItems([rep])).toEqual([]);
  });
});

describe('computeGainLoss', () => {
  test('returns the difference when both values exist', () => {
    expect(computeGainLoss('200.00', 250)).toBe(50);
  });

  test('returns null when market price is missing', () => {
    expect(computeGainLoss('200.00', null)).toBeNull();
  });
});

describe('computePriceRange', () => {
  const variant = (size: string, price: number, sizeSystem: SizeSystem | null = 'mens') => ({
    size,
    sizeType: null,
    sizeSystem,
    price,
    variantId: `variant-${size}-${sizeSystem}`,
  });

  test('returns the lowest and highest price across sizes', () => {
    expect(
      computePriceRange([variant('9', 240), variant('10', 310), variant('11', 199.5)]),
    ).toEqual({ low: 199.5, high: 310 });
  });

  test('ignores sizes with no ask', () => {
    expect(computePriceRange([variant('9', 0), variant('10', 250)])).toEqual({
      low: 250,
      high: 250,
    });
  });

  test("covers only men's sizes of a unisex release, as its range history does", () => {
    expect(
      computePriceRange([
        variant('5', 90, 'youth'),
        variant('8', 500, 'womens'),
        variant('5C', 40, null),
        variant('10', 250),
      ]),
    ).toEqual({ low: 250, high: 250 });
  });

  test("covers women's sizes of a women's-only release", () => {
    expect(computePriceRange([variant('8', 500, 'womens'), variant('9', 450, 'womens')])).toEqual({
      low: 450,
      high: 500,
    });
  });

  test('returns null when no size has a price', () => {
    expect(computePriceRange([])).toBeNull();
    expect(computePriceRange([variant('9', 0)])).toBeNull();
  });
});
