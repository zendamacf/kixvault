import { describe, expect, mock, test } from 'bun:test';

mock.module('./env', () => ({
  env: {
    databaseUrl: 'postgresql://example.com/db',
    kicksdbApiKey: 'KICKS-test-key',
    port: 3000,
    isProduction: false,
  },
}));

const { computeCollectionMarketStats } = await import('./collection-stats');

describe('computeCollectionMarketStats', () => {
  test('sums market value and gain/loss for priceable sneakers with prices', () => {
    const rows = [
      {
        catalogSource: 'kicksdb:stockx',
        sku: 'SKU-1',
        size: '10',
        sizeSystem: 'mens',
        condition: 'deadstock',
        purchasePrice: '200.00',
      },
      {
        catalogSource: 'kicksdb:stockx',
        sku: 'SKU-2',
        size: '11',
        sizeSystem: 'mens',
        condition: 'lightly_worn',
        purchasePrice: '150.00',
      },
      {
        catalogSource: null,
        sku: null,
        size: '9',
        sizeSystem: 'mens',
        condition: 'deadstock',
        purchasePrice: '100.00',
      },
      {
        catalogSource: null,
        sku: 'SKU-3',
        size: '12',
        sizeSystem: 'mens',
        condition: 'worn',
        purchasePrice: '80.00',
      },
    ] as const;

    const prices = new Map([
      [
        'kicksdb:stockx:SKU-1:mens:10',
        { price: 250, pricedAt: new Date(), currency: 'USD', source: 'catalog' as const },
      ],
      [
        'kicksdb:stockx:SKU-2:mens:11',
        { price: 180, pricedAt: new Date(), currency: 'USD', source: 'catalog' as const },
      ],
    ]);

    expect(computeCollectionMarketStats([...rows] as never, prices)).toEqual({
      totalMarketValue: 430,
      totalGainLoss: 80,
      manualValueCount: 0,
      manualValueTotal: 0,
    });
  });

  test('counts manual market values for pairs without a catalog price', () => {
    const rows = [
      {
        catalogSource: 'kicksdb:stockx',
        sku: 'SKU-1',
        size: '12',
        sizeSystem: 'mens',
        purchasePrice: '120.00',
        manualMarketValue: '170.00',
        manualMarketValueSetAt: new Date('2026-12-10T00:00:00.000Z'),
      },
      {
        catalogSource: null,
        sku: null,
        size: '9',
        sizeSystem: 'mens',
        purchasePrice: null,
        manualMarketValue: '90.00',
        manualMarketValueSetAt: new Date('2026-12-10T00:00:00.000Z'),
      },
    ];

    expect(computeCollectionMarketStats(rows as never, new Map())).toEqual({
      totalMarketValue: 260,
      totalGainLoss: 50,
      manualValueCount: 2,
      manualValueTotal: 260,
    });
  });

  test('returns null market stats when no priceable sneakers have prices', () => {
    const rows = [
      {
        catalogSource: 'kicksdb:stockx',
        sku: 'SKU-1',
        size: '10',
        sizeSystem: 'mens',
        condition: 'deadstock',
        purchasePrice: '200.00',
      },
    ] as const;

    expect(computeCollectionMarketStats([...rows], new Map())).toEqual({
      totalMarketValue: null,
      totalGainLoss: null,
      manualValueCount: 0,
      manualValueTotal: 0,
    });
  });
});
