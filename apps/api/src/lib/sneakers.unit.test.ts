import { describe, expect, mock, test } from 'bun:test';

mock.module('./env', () => ({
  env: {
    databaseUrl: 'postgresql://example.com/db',
    kicksdbApiKey: 'KICKS-test-key',
    port: 3000,
    isProduction: false,
    imagePublicBasePath: '/api/images',
    imageStoragePath: './data/images',
  },
}));

const {
  buildRestoreUpdate,
  buildRetireUpdate,
  buildSneakerSearchCondition,
  buildSneakerUpdate,
  buildAuthenticityCondition,
  changesSneakerPriceTarget,
  computeRealizedGainLoss,
  formatSneaker,
  getCatalogLinkedModelFieldViolations,
  isRetired,
  needsSneakerPriceSeed,
  parsePurchaseDate,
  parseSneakerId,
} = await import('./sneakers');

import type { sneakers as sneakersTable } from '@kixvault/db';

type SneakerRow = typeof sneakersTable.$inferSelect;

function createSneakerRow(overrides: Partial<SneakerRow> = {}): SneakerRow {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    userId: 'user-1',
    brand: 'Nike',
    model: 'Air Max 1',
    colorway: 'Anniversary Red',
    size: '10',
    sizeSystem: 'mens',
    condition: 'deadstock',
    purchasePrice: '180.00',
    purchaseDate: new Date('2024-06-15T00:00:00.000Z'),
    notes: 'Deadstock pickup',
    sku: 'TEST-SKU-001',
    catalogSource: 'kicksdb:stockx',
    catalogId: 'air-max-1',
    nickname: 'Anniversary Red',
    releaseDate: new Date('2015-04-25T00:00:00.000Z'),
    description: 'The original Air Max with visible Air cushioning.',
    departureType: null,
    departedOn: null,
    salePrice: null,
    departureNotes: null,
    manualMarketValue: null,
    manualMarketValueSetAt: null,
    isReplica: false,
    replicaBatch: null,
    locationId: null,
    primaryImageId: null,
    searchVector: "'air':1 'max':2 'nike':3",
    createdAt: new Date('2024-01-01T00:00:00.000Z'),
    updatedAt: new Date('2024-01-02T00:00:00.000Z'),
    ...overrides,
  };
}

describe('parseSneakerId', () => {
  test('accepts valid UUIDs', () => {
    expect(parseSneakerId('11111111-1111-4111-8111-111111111111')).toBe(
      '11111111-1111-4111-8111-111111111111',
    );
  });

  test('rejects invalid ids', () => {
    expect(parseSneakerId('not-a-uuid')).toBeNull();
    expect(parseSneakerId('11111111-1111-4111-8111')).toBeNull();
  });
});

describe('parsePurchaseDate', () => {
  test('parses YYYY-MM-DD strings as UTC dates', () => {
    expect(parsePurchaseDate('2024-06-15')?.toISOString()).toBe('2024-06-15T00:00:00.000Z');
  });

  test('returns null for empty values', () => {
    expect(parsePurchaseDate('')).toBeNull();
    expect(parsePurchaseDate(null)).toBeNull();
    expect(parsePurchaseDate(undefined)).toBeNull();
  });
});

describe('formatSneaker', () => {
  test('normalizes numeric and date fields', () => {
    const formatted = formatSneaker(createSneakerRow(), {
      primaryImage: {
        id: '22222222-2222-4222-8222-222222222222',
        sneakerId: '11111111-1111-4111-8111-111111111111',
        sourceUrl: 'https://images.example.com/sneaker.png',
        storagePath: null,
        fetchStatus: 'pending' as const,
        fetchError: null,
        fetchedAt: null,
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
      },
    });

    expect(formatted).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      userId: 'user-1',
      brand: 'Nike',
      model: 'Air Max 1',
      colorway: 'Anniversary Red',
      nickname: 'Anniversary Red',
      size: 10,
      sizeSystem: 'mens',
      condition: 'deadstock',
      purchasePrice: 180,
      purchaseDate: '2024-06-15',
      notes: 'Deadstock pickup',
      location: null,
      sku: 'TEST-SKU-001',
      primaryImage: {
        id: '22222222-2222-4222-8222-222222222222',
        url: 'https://images.example.com/sneaker.png',
      },
      gallery360Images: [],
      catalogSource: 'kicksdb:stockx',
      catalogId: 'air-max-1',
      isReplica: false,
      replicaBatch: null,
      catalogUrl: 'https://stockx.com/air-max-1',
      releaseDate: '2015-04-25',
      description: 'The original Air Max with visible Air cushioning.',
      currentMarketPrice: null,
      pricedAt: null,
      marketPriceSource: null,
      manualMarketValue: null,
      gainLoss: null,
      wearCount: 0,
      costPerWear: null,
      lastWornOn: null,
      suggestedCondition: null,
      departureType: null,
      departedOn: null,
      salePrice: null,
      departureNotes: null,
      realizedGainLoss: null,
      createdAt: '2024-01-01T00:00:00.000Z',
      updatedAt: '2024-01-02T00:00:00.000Z',
    });
  });

  test('includes market pricing fields when provided', () => {
    const formatted = formatSneaker(createSneakerRow(), {
      marketPrice: {
        price: 200,
        pricedAt: new Date('2024-06-20T12:00:00.000Z'),
        currency: 'USD',
        source: 'catalog',
      },
      gallery360Images: [
        {
          id: '33333333-3333-4333-8333-333333333333',
          sneakerId: '11111111-1111-4111-8111-111111111111',
          sourceUrl: 'https://images.stockx.com/360/frame-01.png',
          storagePath: '11111111-1111-4111-8111-111111111111/360/0.webp',
          fetchStatus: 'ready' as const,
          fetchError: null,
          fetchedAt: new Date('2024-01-01T00:00:00.000Z'),
          sortOrder: 0,
          createdAt: new Date('2024-01-01T00:00:00.000Z'),
        },
      ],
    });

    expect(formatted.currentMarketPrice).toBe(200);
    expect(formatted.pricedAt).toBe('2024-06-20T12:00:00.000Z');
    expect(formatted.marketPriceSource).toBe('catalog');
    expect(formatted.gainLoss).toBe(20);
    expect(formatted.gallery360Images).toEqual([
      {
        id: '33333333-3333-4333-8333-333333333333',
        url: '/api/images/11111111-1111-4111-8111-111111111111/360/0',
        sortOrder: 0,
      },
    ]);
  });
});

describe('getCatalogLinkedModelFieldViolations', () => {
  test('returns no violations for sneakers without a SKU', () => {
    const existing = createSneakerRow({ sku: null });

    expect(getCatalogLinkedModelFieldViolations(existing, { brand: 'Adidas' })).toEqual([]);
  });

  test('flags catalog-linked model field changes', () => {
    const existing = createSneakerRow();

    expect(
      getCatalogLinkedModelFieldViolations(existing, {
        brand: 'Adidas',
        notes: 'Updated notes',
      }),
    ).toEqual(['brand']);
  });

  test('flags catalog-linked primary image changes', () => {
    const existing = createSneakerRow();

    expect(
      getCatalogLinkedModelFieldViolations(
        existing,
        { primaryImage: 'https://images.example.com/replacement.png' },
        {
          id: '22222222-2222-4222-8222-222222222222',
          sneakerId: existing.id,
          sourceUrl: 'https://images.example.com/sneaker.png',
          storagePath: null,
          fetchStatus: 'pending' as const,
          fetchError: null,
          fetchedAt: null,
          createdAt: new Date('2024-01-01T00:00:00.000Z'),
        },
      ),
    ).toEqual(['primaryImage']);
  });
});

describe('changesSneakerPriceTarget', () => {
  test('is true when the size or size system changed', () => {
    const existing = createSneakerRow();

    expect(changesSneakerPriceTarget(existing, createSneakerRow({ size: '10.5' }))).toBe(true);
    expect(changesSneakerPriceTarget(existing, createSneakerRow({ sizeSystem: 'womens' }))).toBe(
      true,
    );
    expect(changesSneakerPriceTarget(existing, createSneakerRow({ notes: 'Changed' }))).toBe(false);
  });
});

describe('buildSneakerUpdate', () => {
  test('locks catalog-linked model fields but allows editable fields', () => {
    const existing = createSneakerRow();

    expect(
      buildSneakerUpdate(existing, {
        brand: 'Adidas',
        notes: 'Updated notes',
        purchasePrice: 150,
      }),
    ).toEqual({
      purchasePrice: '150',
      notes: 'Updated notes',
    });
  });

  test('allows model field updates when sneaker is not catalog-linked', () => {
    const existing = createSneakerRow({ sku: null, catalogSource: null, catalogId: null });

    expect(
      buildSneakerUpdate(existing, {
        brand: 'Adidas',
        model: 'Samba',
      }),
    ).toEqual({
      brand: 'Adidas',
      model: 'Samba',
    });
  });

  test('updates the size system, including on catalog-linked pairs', () => {
    expect(buildSneakerUpdate(createSneakerRow(), { sizeSystem: 'womens' })).toEqual({
      sizeSystem: 'womens',
    });
    expect(buildSneakerUpdate(createSneakerRow(), { size: 8 })).toEqual({ size: '8' });
  });

  test('sets a manual market value and when it was set, including on catalog-linked pairs', () => {
    const now = new Date('2026-12-10T00:00:00.000Z');

    expect(buildSneakerUpdate(createSneakerRow(), { manualMarketValue: 170 }, now)).toEqual({
      manualMarketValue: '170',
      manualMarketValueSetAt: now,
    });
  });

  test('clears a manual market value', () => {
    const existing = createSneakerRow({
      manualMarketValue: '170.00',
      manualMarketValueSetAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    expect(buildSneakerUpdate(existing, { manualMarketValue: null })).toEqual({
      manualMarketValue: null,
      manualMarketValueSetAt: null,
    });
  });

  test('keeps the set date when the manual market value is unchanged or omitted', () => {
    const existing = createSneakerRow({
      manualMarketValue: '170.00',
      manualMarketValueSetAt: new Date('2026-01-01T00:00:00.000Z'),
    });

    expect(buildSneakerUpdate(existing, { manualMarketValue: 170 })).toEqual({});
    expect(buildSneakerUpdate(existing, { notes: 'Laces swapped' })).toEqual({
      notes: 'Laces swapped',
    });
  });
});

describe('needsSneakerPriceSeed', () => {
  test('is true when an authentic pair moves to another size', () => {
    const existing = createSneakerRow();

    expect(needsSneakerPriceSeed(existing, createSneakerRow({ size: '10.5' }))).toBe(true);
    expect(needsSneakerPriceSeed(existing, createSneakerRow({ notes: 'Changed' }))).toBe(false);
  });

  test('is true when a rep becomes authentic, so its value shows without waiting a week', () => {
    expect(needsSneakerPriceSeed(createSneakerRow({ isReplica: true }), createSneakerRow())).toBe(
      true,
    );
  });

  test('is false for a rep, even when its size changed', () => {
    expect(
      needsSneakerPriceSeed(
        createSneakerRow({ isReplica: true }),
        createSneakerRow({ isReplica: true, size: '11' }),
      ),
    ).toBe(false);
    expect(needsSneakerPriceSeed(createSneakerRow(), createSneakerRow({ isReplica: true }))).toBe(
      false,
    );
  });
});

describe('buildAuthenticityCondition', () => {
  test('has no condition for all pairs', () => {
    expect(buildAuthenticityCondition('all')).toBeUndefined();
  });

  test('builds a condition for reps and for authentic pairs', () => {
    expect(buildAuthenticityCondition('replica')).toBeDefined();
    expect(buildAuthenticityCondition('authentic')).toBeDefined();
  });
});

describe('formatSneaker replica fields', () => {
  test('exposes the rep flag and batch', () => {
    const formatted = formatSneaker(createSneakerRow({ isReplica: true, replicaBatch: 'LJR' }));

    expect(formatted.isReplica).toBe(true);
    expect(formatted.replicaBatch).toBe('LJR');
  });
});

describe('buildSneakerSearchCondition', () => {
  test('returns undefined for blank search input', () => {
    expect(buildSneakerSearchCondition('   ')).toBeUndefined();
  });

  test('builds a full-text and SKU search condition', () => {
    const condition = buildSneakerSearchCondition('Nike');

    expect(condition).toBeDefined();
  });
});

describe('formatSneaker wear fields', () => {
  test('includes wear stats and a suggested condition', () => {
    const formatted = formatSneaker(createSneakerRow({ condition: 'lightly_worn' }), {
      wearStats: { wearCount: 15, lastWornOn: '2026-11-01' },
    });

    expect(formatted.wearCount).toBe(15);
    expect(formatted.lastWornOn).toBe('2026-11-01');
    expect(formatted.suggestedCondition).toBe('worn');
  });

  test('includes cost per wear for pairs in the vault', () => {
    const formatted = formatSneaker(createSneakerRow({ purchasePrice: '150.00' }), {
      wearStats: { wearCount: 4, lastWornOn: '2026-11-01' },
    });

    expect(formatted.costPerWear).toBe(37.5);
  });
});

describe('retiring pairs', () => {
  test('isRetired is true only when a departure type is set', () => {
    expect(isRetired(createSneakerRow())).toBe(false);
    expect(isRetired(createSneakerRow({ departureType: 'gifted' }))).toBe(true);
  });

  test('buildRetireUpdate maps the input to departure columns', () => {
    expect(
      buildRetireUpdate({
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250.5,
        notes: 'Sold on eBay',
      }),
    ).toEqual({
      departureType: 'sold',
      departedOn: new Date('2025-03-01T00:00:00.000Z'),
      salePrice: '250.5',
      departureNotes: 'Sold on eBay',
      locationId: null,
    });
  });

  test('buildRetireUpdate keeps a zero sale price and drops empty notes', () => {
    expect(
      buildRetireUpdate({
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 0,
        notes: '',
      }),
    ).toMatchObject({ salePrice: '0', departureNotes: null });
    expect(buildRetireUpdate({ departureType: 'lost', departedOn: '2025-03-01' })).toMatchObject({
      salePrice: null,
      departureNotes: null,
    });
  });

  test('buildRestoreUpdate clears every departure column', () => {
    expect(buildRestoreUpdate()).toEqual({
      departureType: null,
      departedOn: null,
      salePrice: null,
      departureNotes: null,
    });
  });

  test('computeRealizedGainLoss is sale price minus purchase price for sold pairs', () => {
    expect(
      computeRealizedGainLoss({
        departureType: 'sold',
        salePrice: '250.00',
        purchasePrice: '180.00',
      }),
    ).toBe(70);
    expect(
      computeRealizedGainLoss({
        departureType: 'sold',
        salePrice: '150.10',
        purchasePrice: '180.00',
      }),
    ).toBe(-29.9);
  });

  test('computeRealizedGainLoss is null for other departures and unknown prices', () => {
    expect(
      computeRealizedGainLoss({
        departureType: 'traded',
        salePrice: '250.00',
        purchasePrice: '180.00',
      }),
    ).toBeNull();
    expect(
      computeRealizedGainLoss({ departureType: 'sold', salePrice: '250.00', purchasePrice: null }),
    ).toBeNull();
    expect(
      computeRealizedGainLoss({ departureType: null, salePrice: null, purchasePrice: '180.00' }),
    ).toBeNull();
  });

  test('formatSneaker exposes departure fields and stops suggesting a condition', () => {
    const active = formatSneaker(createSneakerRow({ condition: 'lightly_worn' }), {
      wearStats: { wearCount: 20, lastWornOn: '2025-01-01' },
    });
    const retired = formatSneaker(
      createSneakerRow({
        condition: 'lightly_worn',
        departureType: 'sold',
        departedOn: new Date('2025-03-01T00:00:00.000Z'),
        salePrice: '250.00',
        departureNotes: 'Sold on eBay',
      }),
      { wearStats: { wearCount: 20, lastWornOn: '2025-01-01' } },
    );

    expect(active.departureType).toBeNull();
    expect(active.suggestedCondition).toBe('worn');
    expect(retired).toMatchObject({
      departureType: 'sold',
      departedOn: '2025-03-01',
      salePrice: 250,
      departureNotes: 'Sold on eBay',
      realizedGainLoss: 70,
      suggestedCondition: null,
    });
  });
});
