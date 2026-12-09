import { describe, expect, mock, test } from 'bun:test';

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
  normalizeMarketPrice,
} = await import('./pricing');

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
        price: 250,
        variantId: 'variant-10',
      },
      {
        size: '10.5',
        sizeType: 'us m',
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

  test("lists a women's-only release under plain sizes", () => {
    const womensOnly = {
      sku: 'FZ4810-200',
      variants: [
        {
          id: 'variant-13w',
          size: '13W',
          size_type: 'us w',
          prices: [{ price: 450, type: 'standard' }],
        },
      ],
    } as StockXProduct;

    expect(extractVariantPrices(womensOnly)).toEqual([
      { size: '13', sizeType: 'us w', price: 450, variantId: 'variant-13w' },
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
  const prices = new Map([['kicksdb:stockx:SKU-1:10', catalogPrice]]);
  const pair = { catalogSource: 'kicksdb:stockx', sku: 'SKU-1', size: '10' };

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
  const variant = (size: string, price: number) => ({
    size,
    sizeType: 'us m',
    price,
    variantId: `variant-${size}`,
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

  test('ignores youth and women sizes, which have no snapshot history', () => {
    expect(computePriceRange([variant('5Y', 90), variant('8W', 500), variant('10', 250)])).toEqual({
      low: 250,
      high: 250,
    });
  });

  test('returns null when no size has a price', () => {
    expect(computePriceRange([])).toBeNull();
    expect(computePriceRange([variant('9', 0)])).toBeNull();
  });
});
