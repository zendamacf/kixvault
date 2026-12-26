import { afterAll, beforeAll, beforeEach, describe, expect, mock, test } from 'bun:test';
import {
  monthlySummaries,
  notifications,
  sneakerGallery360Images,
  sneakerImages,
  sneakers,
  sneakerWears,
} from '@kixvault/db';
import type { CreateSneakerFromCatalogInput, CreateSneakerInput } from '@kixvault/shared';
import { eq } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import type { app as AppType } from '../app';
import {
  getSessionCookie,
  getTestDatabaseUrl,
  prepareTestDatabase,
  registerTestUser,
  resetDatabase,
} from '../test/helpers';
import {
  mockEnsureKicksdbClient,
  mockGetStockxProduct,
  mockIsKicksdbConfigured,
  mockKicksdbSdk,
  resetKicksdbSdkMocks,
} from '../test/mocks/kicksdb';

mockKicksdbSdk();

mock.module('../lib/kicksdb', () => ({
  isKicksdbConfigured: mockIsKicksdbConfigured,
  ensureKicksdbClient: mockEnsureKicksdbClient,
  resetKicksdbClientForTests: () => {},
}));

const testDatabaseUrl = getTestDatabaseUrl();

describe.skipIf(!testDatabaseUrl)('API integration', () => {
  let app: typeof AppType;
  let connectionString = '';

  beforeAll(async () => {
    if (!testDatabaseUrl) {
      return;
    }

    connectionString = testDatabaseUrl;
    await prepareTestDatabase(connectionString);
    process.env.DATABASE_URL = connectionString;
    process.env.SIGNUPS_ENABLED = 'true';

    const appModule = await import('../app');
    app = appModule.app;
  });

  beforeEach(async () => {
    resetKicksdbSdkMocks();
    const { resetRateLimitStoreForTests } = await import('../lib/rate-limit-store');
    resetRateLimitStoreForTests();
    await resetDatabase(connectionString);
  });

  afterAll(async () => {
    if (connectionString) {
      await resetDatabase(connectionString);
    }
  });

  test('GET /api/health returns ok', async () => {
    const response = await app.request('/api/health');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: 'ok',
      app: 'KixVault',
    });
  });

  test('GET /health returns ok text', async () => {
    const response = await app.request('/health');

    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toBe('ok');
  });

  test('POST /api/auth/register creates a user and session', async () => {
    const email = `user-${crypto.randomUUID()}@example.com`;
    const { response, cookie } = await registerTestUser(app, email);

    expect(response.status).toBe(201);
    expect(cookie).toContain('auth_session=');

    const body = (await response.json()) as { user: { email: string } };
    expect(body.user.email).toBe(email);
  });

  test('settings: currency defaults to USD, needs a stored rate, then persists', async () => {
    const { cookie } = await registerTestUser(app, `currency-${crypto.randomUUID()}@example.com`);
    const headers = { Cookie: cookie, 'Content-Type': 'application/json' };
    const patch = (currency: string) =>
      app.request('/api/settings', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ currency }),
      });
    const me = async () =>
      (
        (await (await app.request('/api/auth/me', { headers })).json()) as {
          user: { currency: string };
        }
      ).user.currency;

    expect(await me()).toBe('USD');
    expect((await patch('EUR')).status).toBe(422);

    const { upsertRates } = await import('../lib/exchange-rates');
    await upsertRates({ EUR: 0.9 });

    expect((await patch('EUR')).status).toBe(200);
    expect(await me()).toBe('EUR');

    const rates = (await (
      await app.request('/api/settings/exchange-rates', { headers })
    ).json()) as {
      rates: Record<string, number>;
      updatedAt: string | null;
    };
    expect(rates.rates).toEqual({ USD: 1, EUR: 0.9 });
    expect(rates.updatedAt).not.toBeNull();

    expect((await patch('XXX')).status).toBe(400);
  });

  test('POST /api/auth/register rejects duplicate emails', async () => {
    const email = `duplicate-${crypto.randomUUID()}@example.com`;
    await registerTestUser(app, email);

    const { response } = await registerTestUser(app, email);

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({ error: 'Email already in use' });
  });

  test('GET /api/auth/me returns null without a session', async () => {
    const response = await app.request('/api/auth/me');

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ user: null });
  });

  test('GET /api/sneakers requires authentication', async () => {
    const response = await app.request('/api/sneakers');

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  test('POST /api/sneakers/from-catalog creates a sneaker from a catalog product', async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: '1234567890',
            title: 'Nike Air Max 1',
            brand: 'Nike',
            model: 'Air Max 1',
            primary_title: 'Nike Air Max 1',
            secondary_title: 'Big Bubble',
            sku: '319986-171',
            image: 'https://images.stockx.com/example.png',
            gallery: ['https://images.stockx.com/example-gallery.png'],
            gallery_360: [
              'https://images.stockx.com/360/example-01.png',
              'https://images.stockx.com/360/example-02.png',
            ],
            traits: [],
            variants: [
              {
                id: 'variant-10',
                size: '10',
                size_type: 'us m',
                prices: [{ price: 220, type: 'standard' }],
              },
            ],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const email = `catalog-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const input: CreateSneakerFromCatalogInput = {
      catalogSource: 'kicksdb:stockx',
      catalogId: '1234567890',
      size: 10,
      condition: 'deadstock',
    };

    const response = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    expect(response.status).toBe(201);

    const created = (await response.json()) as {
      sneaker: {
        id: string;
        brand: string;
        sku: string;
        nickname: string | null;
        currentMarketPrice: number | null;
        primaryImage: Array<{ id: string; url: string }> | null;
        gallery360Images: Array<{ id: string; url: string; sortOrder: number }>;
      };
    };
    expect(created.sneaker.nickname).toBe('Big Bubble');
    expect(created.sneaker.currentMarketPrice).toBe(220);
    expect(created.sneaker.primaryImage).toEqual({
      id: expect.any(String),
      url: 'https://images.stockx.com/example.png?bg-remove=true',
    });
    expect(created.sneaker.gallery360Images).toEqual([
      {
        id: expect.any(String),
        url: 'https://images.stockx.com/360/example-01.png?bg-remove=true',
        sortOrder: 0,
      },
      {
        id: expect.any(String),
        url: 'https://images.stockx.com/360/example-02.png?bg-remove=true',
        sortOrder: 1,
      },
    ]);

    const client = postgres(connectionString, { max: 1 });
    const db = drizzle(client);

    try {
      const [sneakerRow] = await db
        .select({
          primaryImageId: sneakers.primaryImageId,
        })
        .from(sneakers)
        .where(eq(sneakers.id, created.sneaker.id));

      const primaryImages = await db
        .select()
        .from(sneakerImages)
        .where(eq(sneakerImages.sneakerId, created.sneaker.id));

      const gallery360Images = await db
        .select()
        .from(sneakerGallery360Images)
        .where(eq(sneakerGallery360Images.sneakerId, created.sneaker.id))
        .orderBy(sneakerGallery360Images.sortOrder);

      expect(sneakerRow?.primaryImageId).toBe(primaryImages[0]?.id);
      expect(primaryImages).toHaveLength(1);
      expect(gallery360Images).toEqual([
        expect.objectContaining({
          sortOrder: 0,
          sourceUrl: 'https://images.stockx.com/360/example-01.png?bg-remove=true',
        }),
        expect.objectContaining({
          sortOrder: 1,
          sourceUrl: 'https://images.stockx.com/360/example-02.png?bg-remove=true',
        }),
      ]);
    } finally {
      await client.end({ timeout: 5 });
    }
  });

  test("prices a unisex release's women's and youth pairs from their own sizes", async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: 'unisex-release',
            title: 'Air Jordan 1 Retro High OG',
            brand: 'Jordan',
            model: 'Air Jordan 1',
            primary_title: 'Air Jordan 1 Retro High OG',
            secondary_title: 'Chicago',
            sku: 'UNISEX-1',
            image: 'https://images.stockx.com/unisex.png',
            gallery: [],
            gallery_360: [],
            traits: [],
            variants: [
              {
                id: 'v-8',
                size: '8',
                size_type: 'us m',
                prices: [{ price: 200, type: 'standard' }],
              },
              {
                id: 'v-10',
                size: '10',
                size_type: 'us m',
                prices: [{ price: 250, type: 'standard' }],
              },
              {
                id: 'v-8w',
                size: '8W',
                size_type: 'us w',
                prices: [{ price: 320, type: 'standard' }],
              },
              {
                id: 'v-5y',
                size: '5Y',
                size_type: 'us',
                prices: [{ price: 140, type: 'standard' }],
              },
            ],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const { cookie } = await registerTestUser(app, `unisex-${crypto.randomUUID()}@example.com`);
    const addPair = async (size: number, sizeSystem?: string) => {
      const response = await app.request('/api/sneakers/from-catalog', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogSource: 'kicksdb:stockx',
          catalogId: 'unisex-release',
          size,
          sizeSystem,
          condition: 'deadstock',
        }),
      });
      expect(response.status).toBe(201);
      return (
        (await response.json()) as {
          sneaker: { id: string; sizeSystem: string; currentMarketPrice: number | null };
        }
      ).sneaker;
    };

    const mens = await addPair(8);
    const womens = await addPair(8, 'womens');
    const youth = await addPair(5, 'youth');

    expect(mens).toMatchObject({ sizeSystem: 'mens', currentMarketPrice: 200 });
    expect(womens).toMatchObject({ sizeSystem: 'womens', currentMarketPrice: 320 });
    expect(youth).toMatchObject({ sizeSystem: 'youth', currentMarketPrice: 140 });

    const historyResponse = await app.request(`/api/sneakers/${womens.id}/price-history`, {
      headers: { Cookie: cookie },
    });
    const { history } = (await historyResponse.json()) as { history: Array<{ price: number }> };
    expect(history.map((entry) => entry.price)).toEqual([320]);

    // Moving a pair to another size system prices it right away.
    const patchResponse = await app.request(`/api/sneakers/${womens.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sizeSystem: 'mens', size: 10 }),
    });
    const patched = (await patchResponse.json()) as {
      sneaker: { sizeSystem: string; currentMarketPrice: number | null };
    };
    expect(patched.sneaker).toMatchObject({ sizeSystem: 'mens', currentMarketPrice: 250 });
  });

  test('grails without a size range over the main size system of their product', async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: 'unisex-grail',
            title: 'Air Jordan 4',
            brand: 'Jordan',
            model: 'Air Jordan 4',
            primary_title: 'Air Jordan 4',
            secondary_title: 'Bred',
            sku: 'UNISEX-G',
            image: 'https://images.stockx.com/grail.png',
            gallery: [],
            gallery_360: [],
            traits: [],
            variants: [
              {
                id: 'v-9',
                size: '9',
                size_type: 'us m',
                prices: [{ price: 210, type: 'standard' }],
              },
              {
                id: 'v-10',
                size: '10',
                size_type: 'us m',
                prices: [{ price: 260, type: 'standard' }],
              },
              {
                id: 'v-7w',
                size: '7W',
                size_type: 'us w',
                prices: [{ price: 900, type: 'standard' }],
              },
            ],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const { cookie } = await registerTestUser(app, `range-${crypto.randomUUID()}@example.com`);
    const response = await app.request('/api/wishlist/from-catalog', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ catalogSource: 'kicksdb:stockx', catalogId: 'unisex-grail' }),
    });
    expect(response.status).toBe(201);
    const { item } = (await response.json()) as {
      item: { id: string; targetSizeSystem: string; priceRange: { low: number; high: number } };
    };
    expect(item.targetSizeSystem).toBe('mens');
    expect(item.priceRange).toEqual({ low: 210, high: 260 });

    const historyResponse = await app.request(`/api/wishlist/${item.id}/price-history`, {
      headers: { Cookie: cookie },
    });
    const { rangeHistory } = (await historyResponse.json()) as {
      rangeHistory: Array<{ low: number; high: number }>;
    };
    expect(rangeHistory.map(({ low, high }) => ({ low, high }))).toEqual([{ low: 210, high: 260 }]);
  });

  test("POST /api/sneakers/from-catalog defaults a women's-only release to women's sizes", async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: 'womens-only-release',
            title: "Air Jordan 1 Low (Women's)",
            brand: 'Jordan',
            model: 'Air Jordan 1 Low',
            primary_title: 'Air Jordan 1 Low',
            secondary_title: "While You Were Sleeping (Women's)",
            sku: 'FZ4810-200',
            image: 'https://images.stockx.com/womens.png',
            gallery: [],
            gallery_360: [],
            traits: [],
            variants: [
              {
                id: 'variant-8w',
                size: '8W',
                size_type: 'us w',
                prices: [{ price: 300, type: 'standard' }],
              },
            ],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const { cookie } = await registerTestUser(app, `womens-${crypto.randomUUID()}@example.com`);

    const response = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        catalogSource: 'kicksdb:stockx',
        catalogId: 'womens-only-release',
        size: 8,
        condition: 'deadstock',
      }),
    });

    expect(response.status).toBe(201);
    const created = (await response.json()) as {
      sneaker: { id: string; sizeSystem: string; currentMarketPrice: number | null };
    };
    expect(created.sneaker.sizeSystem).toBe('womens');
    expect(created.sneaker.currentMarketPrice).toBe(300);

    // A PATCH without a size system keeps it; one with a size system changes it.
    const keepResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ notes: 'Size up' }),
    });
    const kept = (await keepResponse.json()) as { sneaker: { sizeSystem: string } };
    expect(kept.sneaker.sizeSystem).toBe('womens');

    const changeResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sizeSystem: 'mens' }),
    });
    const changed = (await changeResponse.json()) as { sneaker: { sizeSystem: string } };
    expect(changed.sneaker.sizeSystem).toBe('mens');
  });

  test('POST /api/sneakers/from-catalog returns 400 for invalid catalog product', async () => {
    const email = `catalog-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const response = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { Cookie: cookie },
    });

    expect(response.status).toBe(400);
  });

  test('POST /api/sneakers/custom creates a sneaker from custom input', async () => {
    const email = `custom-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const input: CreateSneakerInput = {
      brand: 'Nike',
      model: 'Air Force 1',
      colorway: 'White',
      size: 10,
      condition: 'deadstock',
      nickname: 'Big Bubble',
      primaryImage: 'https://images.example.com/air-force-1.png',
    };

    const response = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });

    expect(response.status).toBe(201);

    const created = (await response.json()) as {
      sneaker: {
        id: string;
        brand: string;
        sku: string | null;
        nickname: string | null;
        primaryImage: { id: string; url: string } | null;
      };
    };
    expect(created.sneaker.nickname).toBe('Big Bubble');
    expect(created.sneaker.primaryImage).toEqual({
      id: expect.any(String),
      url: 'https://images.example.com/air-force-1.png',
    });
  });

  test('a manual market value prices a pair without a catalog price, and can be cleared', async () => {
    const { cookie } = await registerTestUser(app, `manual-${crypto.randomUUID()}@example.com`);
    const headers = { Cookie: cookie, 'Content-Type': 'application/json' };

    const createResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        brand: 'Nike',
        model: 'Air Max 90',
        size: 12,
        condition: 'deadstock',
        purchasePrice: 120,
      } satisfies CreateSneakerInput),
    });
    const { sneaker: created } = (await createResponse.json()) as {
      sneaker: { id: string; currentMarketPrice: number | null; marketPriceSource: string | null };
    };

    expect(created.currentMarketPrice).toBeNull();
    expect(created.marketPriceSource).toBeNull();

    const patchResponse = await app.request(`/api/sneakers/${created.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ manualMarketValue: 170 }),
    });

    expect(patchResponse.status).toBe(200);
    expect(
      ((await patchResponse.json()) as { sneaker: Record<string, unknown> }).sneaker,
    ).toMatchObject({
      currentMarketPrice: 170,
      marketPriceSource: 'manual',
      manualMarketValue: 170,
      pricedAt: expect.any(String),
      gainLoss: 50,
    });

    const statsResponse = await app.request('/api/stats', { headers: { Cookie: cookie } });
    expect(((await statsResponse.json()) as { stats: unknown }).stats).toMatchObject({
      totalMarketValue: 170,
      totalGainLoss: 50,
      manualValueCount: 1,
      manualValueTotal: 170,
    });

    const clearResponse = await app.request(`/api/sneakers/${created.id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ manualMarketValue: null }),
    });
    expect(
      ((await clearResponse.json()) as { sneaker: Record<string, unknown> }).sneaker,
    ).toMatchObject({
      currentMarketPrice: null,
      marketPriceSource: null,
      manualMarketValue: null,
      pricedAt: null,
    });
  });

  test('POST /api/sneakers/custom returns 400 for invalid custom input', async () => {
    const email = `custom-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const response = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { Cookie: cookie },
    });

    expect(response.status).toBe(400);
  });

  test('authenticated sneaker CRUD and search flow', async () => {
    const email = `collector-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const createResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        brand: 'Nike',
        model: 'Air Max 1',
        colorway: 'Anniversary Red',
        nickname: 'Big Bubble',
        size: 10,
        condition: 'deadstock',
        purchasePrice: 180,
        purchaseDate: '2024-06-15',
        notes: 'Deadstock pickup',
        sku: 'TEST-SKU-001',
      }),
    });

    expect(createResponse.status).toBe(201);

    const created = (await createResponse.json()) as {
      sneaker: { id: string; brand: string; sku: string; nickname: string | null };
    };
    expect(created.sneaker.nickname).toBe('Big Bubble');

    const listResponse = await app.request('/api/sneakers', {
      headers: { Cookie: cookie },
    });

    expect(listResponse.status).toBe(200);

    const listed = (await listResponse.json()) as { sneakers: Array<{ id: string }> };
    expect(listed.sneakers).toHaveLength(1);
    expect(listed.sneakers[0]?.id).toBe(created.sneaker.id);

    const searchResponse = await app.request('/api/sneakers?search=Nike', {
      headers: { Cookie: cookie },
    });

    expect(searchResponse.status).toBe(200);

    const searched = (await searchResponse.json()) as { sneakers: Array<{ id: string }> };
    expect(searched.sneakers.some((sneaker) => sneaker.id === created.sneaker.id)).toBe(true);

    const conditionResponse = await app.request('/api/sneakers?condition=deadstock', {
      headers: { Cookie: cookie },
    });

    expect(conditionResponse.status).toBe(200);

    const conditioned = (await conditionResponse.json()) as { sneakers: Array<{ id: string }> };
    expect(conditioned.sneakers.some((sneaker) => sneaker.id === created.sneaker.id)).toBe(true);

    const detailResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      headers: { Cookie: cookie },
    });

    expect(detailResponse.status).toBe(200);

    const detail = (await detailResponse.json()) as { sneaker: { brand: string } };
    expect(detail.sneaker.brand).toBe('Nike');

    const noopUpdateResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({}),
    });

    expect(noopUpdateResponse.status).toBe(200);

    const updateResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookie,
      },
      body: JSON.stringify({
        notes: 'Worn once',
        purchasePrice: 150,
      }),
    });

    expect(updateResponse.status).toBe(200);

    const updated = (await updateResponse.json()) as { sneaker: { notes: string | null } };
    expect(updated.sneaker.notes).toBe('Worn once');

    const statsResponse = await app.request('/api/stats', {
      headers: { Cookie: cookie },
    });

    expect(statsResponse.status).toBe(200);

    const stats = (await statsResponse.json()) as {
      stats: { count: number; totalSpend: number };
    };
    expect(stats.stats.count).toBe(1);
    expect(stats.stats.totalSpend).toBe(150);

    const analyticsResponse = await app.request('/api/stats/analytics', {
      headers: { Cookie: cookie },
    });

    expect(analyticsResponse.status).toBe(200);

    const analytics = (await analyticsResponse.json()) as {
      analytics: { totalPairs: number; wearsByMonth: unknown[]; brands: { count: number }[] };
    };
    expect(analytics.analytics.totalPairs).toBe(1);
    expect(analytics.analytics.wearsByMonth).toHaveLength(12);
    expect(analytics.analytics.brands[0]?.count).toBe(1);

    const deleteResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });

    expect(deleteResponse.status).toBe(200);
    await expect(deleteResponse.json()).resolves.toEqual({ success: true });

    const missingDetailResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      headers: { Cookie: cookie },
    });

    expect(missingDetailResponse.status).toBe(404);

    const missingDeleteResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });

    expect(missingDeleteResponse.status).toBe(404);
  });

  test('PATCH /api/sneakers/:id updates primary image for manual sneakers', async () => {
    const email = `manual-images-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const createResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        brand: 'Nike',
        model: 'Air Max 1',
        size: 10,
        condition: 'deadstock',
        primaryImage: 'https://images.example.com/original.png',
      }),
    });

    expect(createResponse.status).toBe(201);

    const created = (await createResponse.json()) as { sneaker: { id: string } };

    const updateResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        primaryImage: 'https://images.example.com/updated.png',
      }),
    });

    expect(updateResponse.status).toBe(200);

    const updated = (await updateResponse.json()) as {
      sneaker: {
        primaryImage: { url: string } | null;
      };
    };
    expect(updated.sneaker.primaryImage).toEqual({
      id: expect.any(String),
      url: 'https://images.example.com/updated.png',
    });
  });

  test('POST /api/sneakers/from-catalog returns 503 when KicksDB is not configured', async () => {
    const email = `catalog-503-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const response = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        catalogSource: 'kicksdb:stockx',
        catalogId: '1234567890',
        size: 10,
        condition: 'deadstock',
      }),
    });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: 'Catalog is not configured' });
  });

  test('returns 404 for unknown sneaker ids', async () => {
    const email = `missing-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);
    const unknownId = '22222222-2222-4222-8222-222222222222';

    const detailResponse = await app.request(`/api/sneakers/${unknownId}`, {
      headers: { Cookie: cookie },
    });

    expect(detailResponse.status).toBe(404);

    const updateResponse = await app.request(`/api/sneakers/${unknownId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ notes: 'Nope' }),
    });

    expect(updateResponse.status).toBe(404);
  });

  test('PATCH /api/sneakers/:id rejects catalog-linked model field changes', async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: '1234567890',
            title: 'Nike Air Max 1',
            brand: 'Nike',
            model: 'Air Max 1',
            primary_title: 'Nike Air Max 1',
            secondary_title: 'Big Bubble',
            sku: '319986-171',
            image: 'https://images.stockx.com/example.png',
            gallery: [],
            traits: [],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const email = `catalog-edit-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const createResponse = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        catalogSource: 'kicksdb:stockx',
        catalogId: '1234567890',
        size: 10,
        condition: 'deadstock',
      }),
    });

    expect(createResponse.status).toBe(201);

    const created = (await createResponse.json()) as { sneaker: { id: string } };

    const updateResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ brand: 'Adidas' }),
    });

    expect(updateResponse.status).toBe(400);
    await expect(updateResponse.json()).resolves.toEqual({
      error: 'Cannot update brand for catalog-linked sneakers',
    });
  });

  test('PATCH /api/sneakers/:id rejects catalog-linked image changes', async () => {
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: '1234567890',
            title: 'Nike Air Max 1',
            brand: 'Nike',
            model: 'Air Max 1',
            primary_title: 'Nike Air Max 1',
            secondary_title: 'Big Bubble',
            sku: '319986-171',
            image: 'https://images.stockx.com/example.png',
            gallery: [],
            traits: [],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const email = `catalog-images-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const createResponse = await app.request('/api/sneakers/from-catalog', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        catalogSource: 'kicksdb:stockx',
        catalogId: '1234567890',
        size: 10,
        condition: 'deadstock',
      }),
    });

    expect(createResponse.status).toBe(201);

    const created = (await createResponse.json()) as { sneaker: { id: string } };

    const updateResponse = await app.request(`/api/sneakers/${created.sneaker.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({
        primaryImage: 'https://images.example.com/replacement.png',
      }),
    });

    expect(updateResponse.status).toBe(400);
    await expect(updateResponse.json()).resolves.toEqual({
      error: 'Cannot update primaryImage for catalog-linked sneakers',
    });
  });

  test('POST /api/auth/login validates credentials', async () => {
    const email = `login-${crypto.randomUUID()}@example.com`;
    const password = 'password123';
    await registerTestUser(app, email, password);

    const validLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    expect(validLogin.status).toBe(200);
    expect(getSessionCookie(validLogin)).toContain('auth_session=');

    const invalidLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'wrong-password' }),
    });

    expect(invalidLogin.status).toBe(401);
    await expect(invalidLogin.json()).resolves.toEqual({ error: 'Invalid email or password' });
  });

  test('POST /api/auth/login returns 429 when the auth rate limit is exceeded', async () => {
    for (let index = 0; index < 10; index += 1) {
      const response = await app.request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'missing@example.com', password: 'wrong-password' }),
      });

      expect(response.status).toBe(401);
    }

    const blocked = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing@example.com', password: 'wrong-password' }),
    });

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    await expect(blocked.json()).resolves.toEqual({ error: 'Too many requests' });
  });

  test('GET /api/catalog/search returns 503 when KicksDB is not configured', async () => {
    const email = `catalog-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const response = await app.request('/api/catalog/search?q=jordan&limit=10', {
      headers: { Cookie: cookie },
    });

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ error: 'Catalog search is not configured' });
  });

  test('GET /api/images/:sneakerId enforces authentication and ownership', async () => {
    const ownerEmail = `image-owner-${crypto.randomUUID()}@example.com`;
    const otherEmail = `image-other-${crypto.randomUUID()}@example.com`;
    const { cookie: ownerCookie } = await registerTestUser(app, ownerEmail);
    const { cookie: otherCookie } = await registerTestUser(app, otherEmail);

    const createResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({
        brand: 'Nike',
        model: 'Air Max 1',
        size: 10,
        condition: 'deadstock',
        primaryImage: 'https://images.example.com/owner.png',
      }),
    });

    expect(createResponse.status).toBe(201);

    const created = (await createResponse.json()) as { sneaker: { id: string } };

    const unauthenticated = await app.request(`/api/images/${created.sneaker.id}`);
    expect(unauthenticated.status).toBe(401);

    const forbidden = await app.request(`/api/images/${created.sneaker.id}`, {
      headers: { Cookie: otherCookie },
    });
    expect(forbidden.status).toBe(403);

    const allowed = await app.request(`/api/images/${created.sneaker.id}`, {
      headers: { Cookie: ownerCookie },
    });
    expect([200, 302]).toContain(allowed.status);
  });

  test('GET /api/wishlist requires authentication', async () => {
    const response = await app.request('/api/wishlist');

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  test('wishlist custom item can move to collection', async () => {
    const email = `wishlist-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const createResponse = await app.request('/api/wishlist/custom', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Adidas',
        model: 'Samba',
        targetSize: 9,
        targetSizeSystem: 'womens',
        priority: 'high',
        notes: 'Classic white',
      }),
    });

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as { item: { id: string; brand: string } };
    expect(created.item.brand).toBe('Adidas');

    const listResponse = await app.request('/api/wishlist', {
      headers: { Cookie: cookie },
    });
    const listBody = (await listResponse.json()) as { items: Array<{ id: string }> };
    expect(listBody.items).toHaveLength(1);

    const moveResponse = await app.request(`/api/wishlist/${created.item.id}/move-to-collection`, {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        size: 9,
        condition: 'deadstock',
        purchasePrice: 120,
      }),
    });

    expect(moveResponse.status).toBe(201);
    const moved = (await moveResponse.json()) as {
      sneaker: { brand: string; size: number; sizeSystem: string };
    };
    expect(moved.sneaker.brand).toBe('Adidas');
    expect(moved.sneaker.size).toBe(9);
    // The pair takes the grail's size system when the move does not name one.
    expect(moved.sneaker.sizeSystem).toBe('womens');

    const listAfterMove = await app.request('/api/wishlist', {
      headers: { Cookie: cookie },
    });
    const afterBody = (await listAfterMove.json()) as { items: unknown[] };
    expect(afterBody.items).toHaveLength(0);

    const sneakersResponse = await app.request('/api/sneakers', {
      headers: { Cookie: cookie },
    });
    const sneakersBody = (await sneakersResponse.json()) as {
      sneakers: Array<{ brand: string }>;
    };
    expect(sneakersBody.sneakers.some((sneaker) => sneaker.brand === 'Adidas')).toBe(true);
  });

  test('adding a matching sneaker clears the grail from wishlist', async () => {
    const email = `grail-clear-${crypto.randomUUID()}@example.com`;
    const { cookie } = await registerTestUser(app, email);

    const grailResponse = await app.request('/api/wishlist/custom', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'New Balance',
        model: '550',
        priority: 'high',
      }),
    });

    expect(grailResponse.status).toBe(201);

    const auditAfterGrail = await app.request('/api/audit', {
      headers: { Cookie: cookie },
    });
    const grailAuditBody = (await auditAfterGrail.json()) as {
      events: Array<{ action: string; metadata?: { brand?: string } }>;
    };
    expect(
      grailAuditBody.events.some(
        (event) => event.action === 'grail.added' && event.metadata?.brand === 'New Balance',
      ),
    ).toBe(true);

    const createSneakerResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'New Balance',
        model: '550',
        size: 10,
        condition: 'deadstock',
      }),
    });

    expect(createSneakerResponse.status).toBe(201);
    const created = (await createSneakerResponse.json()) as {
      sneaker: { brand: string; model: string };
      clearedGrails: Array<{ brand: string; model: string }>;
    };
    expect(created.clearedGrails).toHaveLength(1);
    expect(created.clearedGrails[0].brand).toBe('New Balance');

    const listResponse = await app.request('/api/wishlist', {
      headers: { Cookie: cookie },
    });
    const listBody = (await listResponse.json()) as { items: unknown[] };
    expect(listBody.items).toHaveLength(0);

    const auditAfterCop = await app.request('/api/audit', {
      headers: { Cookie: cookie },
    });
    const copAuditBody = (await auditAfterCop.json()) as {
      events: Array<{ action: string; metadata?: { brand?: string } }>;
    };
    expect(
      copAuditBody.events.some(
        (event) =>
          event.action === 'sneaker.created_from_grail' && event.metadata?.brand === 'New Balance',
      ),
    ).toBe(true);
  });

  test('PATCH /api/wishlist/:id updates grail fields for the owner', async () => {
    const ownerEmail = `wishlist-patch-${crypto.randomUUID()}@example.com`;
    const otherEmail = `wishlist-patch-other-${crypto.randomUUID()}@example.com`;
    const { cookie: ownerCookie } = await registerTestUser(app, ownerEmail);
    const { cookie: otherCookie } = await registerTestUser(app, otherEmail);

    const createResponse = await app.request('/api/wishlist/custom', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'New Balance',
        model: '550',
        priority: 'medium',
        notes: 'Before edit',
      }),
    });

    expect(createResponse.status).toBe(201);
    const created = (await createResponse.json()) as { item: { id: string } };

    const invalidPatch = await app.request('/api/wishlist/not-a-uuid', {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ priority: 'high' }),
    });
    expect(invalidPatch.status).toBe(400);

    const forbiddenPatch = await app.request(`/api/wishlist/${created.item.id}`, {
      method: 'PATCH',
      headers: { Cookie: otherCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ priority: 'high' }),
    });
    expect(forbiddenPatch.status).toBe(404);

    const patchResponse = await app.request(`/api/wishlist/${created.item.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        priority: 'high',
        notes: 'After edit',
      }),
    });

    expect(patchResponse.status).toBe(200);
    const patched = (await patchResponse.json()) as {
      item: { priority: string; notes: string | null };
    };
    expect(patched.item.priority).toBe('high');
    expect(patched.item.notes).toBe('After edit');

    const noopPatch = await app.request(`/api/wishlist/${created.item.id}`, {
      method: 'PATCH',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(noopPatch.status).toBe(200);
    const noopBody = (await noopPatch.json()) as { item: { priority: string } };
    expect(noopBody.item.priority).toBe('high');

    const getResponse = await app.request(`/api/wishlist/${created.item.id}`, {
      headers: { Cookie: ownerCookie },
    });
    expect(getResponse.status).toBe(200);

    const deleteResponse = await app.request(`/api/wishlist/${created.item.id}`, {
      method: 'DELETE',
      headers: { Cookie: ownerCookie },
    });
    expect(deleteResponse.status).toBe(200);

    const missingGet = await app.request(`/api/wishlist/${created.item.id}`, {
      headers: { Cookie: ownerCookie },
    });
    expect(missingGet.status).toBe(404);
  });

  test('grails get market prices: a price for a size, a range without one', async () => {
    let askFor10 = 250;
    mockIsKicksdbConfigured.mockReturnValue(true);
    mockGetStockxProduct.mockImplementation(() =>
      Promise.resolve({
        data: {
          data: {
            slug: 'aj1-chicago',
            title: 'Jordan 1 Retro High OG Chicago',
            brand: 'Jordan',
            model: 'Jordan 1 Retro High OG',
            primary_title: 'Jordan 1 Retro High OG',
            secondary_title: 'Chicago',
            sku: 'DZ5485-612',
            image: 'https://images.stockx.com/aj1.png',
            gallery: [],
            traits: [],
            variants: [
              {
                id: 'variant-10',
                size: '10',
                size_type: 'us m',
                prices: [{ price: askFor10, type: 'standard' }],
              },
              {
                id: 'variant-10-5',
                size: '10.5',
                size_type: 'us m',
                prices: [{ price: 300, type: 'standard' }],
              },
              {
                id: 'variant-11',
                size: '11',
                size_type: 'us m',
                prices: [{ price: 0, type: 'standard' }],
              },
            ],
          },
        },
        error: null,
        response: { status: 200 },
      }),
    );

    const { cookie } = await registerTestUser(
      app,
      `grail-prices-${crypto.randomUUID()}@example.com`,
    );
    const { cookie: otherCookie } = await registerTestUser(
      app,
      `grail-prices-other-${crypto.randomUUID()}@example.com`,
    );

    type GrailBody = {
      item: {
        id: string;
        targetSize: number | null;
        currentMarketPrice: number | null;
        pricedAt: string | null;
        priceRange: { low: number; high: number } | null;
      };
    };

    const addGrail = async (targetSize?: number) => {
      const response = await app.request('/api/wishlist/from-catalog', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogSource: 'kicksdb:stockx',
          catalogId: 'aj1-chicago',
          targetSize,
        }),
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as GrailBody).item;
    };

    const sized = await addGrail(10);
    expect(sized.targetSize).toBe(10);
    expect(sized.currentMarketPrice).toBe(250);
    expect(sized.pricedAt).not.toBeNull();
    expect(sized.priceRange).toBeNull();

    const unsized = await addGrail();
    expect(unsized.targetSize).toBeNull();
    expect(unsized.currentMarketPrice).toBeNull();
    expect(unsized.priceRange).toEqual({ low: 250, high: 300 });

    const sizedHistory = await app.request(`/api/wishlist/${sized.id}/price-history`, {
      headers: { Cookie: cookie },
    });
    expect(sizedHistory.status).toBe(200);
    const sizedHistoryBody = (await sizedHistory.json()) as { history: Array<{ price: number }> };
    expect(sizedHistoryBody.history.map((entry) => entry.price)).toEqual([250]);

    const unsizedHistory = await app.request(`/api/wishlist/${unsized.id}/price-history`, {
      headers: { Cookie: cookie },
    });
    // Every numeric size got a snapshot when the grail was added; size 11 has no ask.
    await expect(unsizedHistory.json()).resolves.toEqual({
      history: [],
      rangeHistory: [{ snapshotDate: expect.any(String), low: 250, high: 300 }],
    });

    const otherHistory = await app.request(`/api/wishlist/${sized.id}/price-history`, {
      headers: { Cookie: otherCookie },
    });
    expect(otherHistory.status).toBe(404);

    const patchResponse = await app.request(`/api/wishlist/${unsized.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetSize: 10.5 }),
    });
    expect(patchResponse.status).toBe(200);
    const patched = ((await patchResponse.json()) as GrailBody).item;
    expect(patched.targetSize).toBe(10.5);
    expect(patched.currentMarketPrice).toBe(300);
    expect(patched.priceRange).toBeNull();

    // The weekly refresh covers grails even when the user owns no pairs.
    askFor10 = 260;
    const { runPricingRefresh } = await import('../jobs/pricing-refresh');
    const result = await runPricingRefresh();
    expect(result).toEqual({ status: 'completed', productsRefreshed: 1, pricesUpdated: 2 });

    const listResponse = await app.request('/api/wishlist', { headers: { Cookie: cookie } });
    const list = (await listResponse.json()) as { items: GrailBody['item'][] };
    const refreshed = list.items.find((item) => item.id === sized.id);
    expect(refreshed?.currentMarketPrice).toBe(260);

    // Both sized grails count toward the list cost. Today's snapshots were stored when the
    // grails were added, and a snapshot is kept once per day, so they hold 250 and 300.
    const analyticsResponse = await app.request('/api/stats/analytics', {
      headers: { Cookie: cookie },
    });
    const { analytics } = (await analyticsResponse.json()) as {
      analytics: {
        grailListCost: Array<{ confirmed: number | null; low: number; high: number }>;
        trackedGrails: number;
        totalGrails: number;
      };
    };
    expect(analytics.grailListCost).toEqual([
      { date: expect.any(String), confirmed: 550, low: 550, high: 550 },
    ]);
    expect(analytics.trackedGrails).toBe(2);
    expect(analytics.totalGrails).toBe(2);

    const clearResponse = await app.request(`/api/wishlist/${sized.id}`, {
      method: 'PATCH',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetSize: null }),
    });
    const cleared = ((await clearResponse.json()) as GrailBody).item;
    expect(cleared.targetSize).toBeNull();
    expect(cleared.currentMarketPrice).toBeNull();
    expect(cleared.priceRange).toEqual({ low: 260, high: 300 });
  });

  test('GET /api/audit requires authentication', async () => {
    const response = await app.request('/api/audit');

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({ error: 'Unauthorized' });
  });

  test('GET /api/audit returns only the current user events', async () => {
    const ownerEmail = `audit-owner-${crypto.randomUUID()}@example.com`;
    const otherEmail = `audit-other-${crypto.randomUUID()}@example.com`;
    const { cookie: ownerCookie } = await registerTestUser(app, ownerEmail);
    const { cookie: otherCookie } = await registerTestUser(app, otherEmail);

    const ownerAudit = await app.request('/api/audit', {
      headers: { Cookie: ownerCookie },
    });

    expect(ownerAudit.status).toBe(200);
    const ownerBody = (await ownerAudit.json()) as {
      events: Array<{ action: string }>;
      retentionDays: number;
    };
    expect(ownerBody.retentionDays).toBe(90);
    expect(ownerBody.events.some((event) => event.action === 'auth.register')).toBe(true);

    const otherAudit = await app.request('/api/audit', {
      headers: { Cookie: otherCookie },
    });
    const otherBody = (await otherAudit.json()) as { events: Array<{ action: string }> };
    expect(otherBody.events.some((event) => event.action === 'auth.register')).toBe(true);
    expect(otherBody.events.length).toBe(1);

    const createResponse = await app.request('/api/sneakers/custom', {
      method: 'POST',
      headers: { Cookie: ownerCookie, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        brand: 'Nike',
        model: 'Dunk Low',
        size: 10,
        condition: 'deadstock',
      }),
    });

    expect(createResponse.status).toBe(201);

    const ownerAuditAfterCreate = await app.request('/api/audit', {
      headers: { Cookie: ownerCookie },
    });
    const ownerAfterBody = (await ownerAuditAfterCreate.json()) as {
      events: Array<{ action: string; metadata?: { brand?: string } }>;
    };
    expect(
      ownerAfterBody.events.some(
        (event) => event.action === 'sneaker.created' && event.metadata?.brand === 'Nike',
      ),
    ).toBe(true);

    const otherAuditAfterOwnerCreate = await app.request('/api/audit', {
      headers: { Cookie: otherCookie },
    });
    const otherAfterBody = (await otherAuditAfterOwnerCreate.json()) as {
      events: Array<{ action: string }>;
    };
    expect(otherAfterBody.events.some((event) => event.action === 'sneaker.created')).toBe(false);
  });
  describe('wear tracking', () => {
    type WearSneaker = {
      id: string;
      condition: string;
      wearCount: number;
      lastWornOn: string | null;
      suggestedCondition: string | null;
    };

    async function createSneaker(cookie: string, condition: string) {
      const response = await app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand: 'Nike', model: 'Dunk Low', size: 10, condition }),
      });
      const body = (await response.json()) as { sneaker: WearSneaker };
      return body.sneaker;
    }

    function logWear(cookie: string, sneakerId: string, wornOn?: string) {
      return app.request(`/api/wears/${sneakerId}`, {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(wornOn ? { wornOn } : {}),
      });
    }

    function removeWear(cookie: string, sneakerId: string, date: string) {
      return app.request(`/api/wears/${sneakerId}/${date}`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });
    }

    test('requires authentication', async () => {
      const response = await app.request('/api/wears?from=2026-11-01&to=2026-11-30');

      expect(response.status).toBe(401);
    });

    test('first wear of a deadstock pair moves it to lightly worn', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'deadstock');

      const response = await logWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as {
        created: boolean;
        conditionChanged: boolean;
        sneaker: WearSneaker;
      };

      expect(response.status).toBe(201);
      expect(body.created).toBe(true);
      expect(body.conditionChanged).toBe(true);
      expect(body.sneaker.condition).toBe('lightly_worn');
      expect(body.sneaker.wearCount).toBe(1);
      expect(body.sneaker.lastWornOn).toBe('2026-11-01');
    });

    test('logging the same day twice does not duplicate the wear', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');

      await logWear(cookie, sneaker.id, '2026-11-01');
      const response = await logWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as { created: boolean; sneaker: WearSneaker };

      expect(response.status).toBe(200);
      expect(body.created).toBe(false);
      expect(body.sneaker.wearCount).toBe(1);
    });

    test('does not change the condition of pairs that are not deadstock', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');

      const response = await logWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as {
        conditionChanged: boolean;
        sneaker: WearSneaker;
      };

      expect(body.conditionChanged).toBe(false);
      expect(body.sneaker.condition).toBe('worn');
    });

    test('suggests the next condition after 15 wears', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'lightly_worn');

      for (let day = 1; day <= 15; day++) {
        await logWear(cookie, sneaker.id, `2026-10-${String(day).padStart(2, '0')}`);
      }

      const response = await app.request(`/api/sneakers/${sneaker.id}`, {
        headers: { Cookie: cookie },
      });
      const body = (await response.json()) as { sneaker: WearSneaker };

      expect(body.sneaker.wearCount).toBe(15);
      expect(body.sneaker.suggestedCondition).toBe('worn');
    });

    test('removing the only wear reverts the automatic deadstock change', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'deadstock');
      await logWear(cookie, sneaker.id, '2026-11-01');

      const response = await removeWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as {
        conditionReverted: boolean;
        sneaker: WearSneaker;
      };

      expect(response.status).toBe(200);
      expect(body.conditionReverted).toBe(true);
      expect(body.sneaker.condition).toBe('deadstock');
      expect(body.sneaker.wearCount).toBe(0);
    });

    test('removing one of several wears keeps the condition', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'deadstock');
      await logWear(cookie, sneaker.id, '2026-11-01');
      await logWear(cookie, sneaker.id, '2026-11-02');

      const response = await removeWear(cookie, sneaker.id, '2026-11-02');
      const body = (await response.json()) as {
        conditionReverted: boolean;
        sneaker: WearSneaker;
      };

      expect(body.conditionReverted).toBe(false);
      expect(body.sneaker.condition).toBe('lightly_worn');
      expect(body.sneaker.wearCount).toBe(1);
    });

    test('does not revert a lightly worn condition the user set by hand', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'lightly_worn');
      await logWear(cookie, sneaker.id, '2026-11-01');

      const response = await removeWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as {
        conditionReverted: boolean;
        sneaker: WearSneaker;
      };

      expect(body.conditionReverted).toBe(false);
      expect(body.sneaker.condition).toBe('lightly_worn');
    });

    test('does not revert when the first wear is removed but other wears remain', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'deadstock');
      await logWear(cookie, sneaker.id, '2026-11-01');
      await logWear(cookie, sneaker.id, '2026-11-02');

      const response = await removeWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as {
        conditionReverted: boolean;
        sneaker: WearSneaker;
      };

      expect(body.conditionReverted).toBe(false);
      expect(body.sneaker.condition).toBe('lightly_worn');
      expect(body.sneaker.wearCount).toBe(1);
    });

    test('does not revert a condition the user set by hand', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');
      await logWear(cookie, sneaker.id, '2026-11-01');

      const response = await removeWear(cookie, sneaker.id, '2026-11-01');
      const body = (await response.json()) as { sneaker: WearSneaker };

      expect(body.sneaker.condition).toBe('worn');
    });

    test('returns 404 when removing a wear that does not exist', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');

      const response = await removeWear(cookie, sneaker.id, '2026-11-01');

      expect(response.status).toBe(404);
    });

    test('lists wears in a date range with sneaker details', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');
      await logWear(cookie, sneaker.id, '2026-10-31');
      await logWear(cookie, sneaker.id, '2026-11-05');

      const response = await app.request('/api/wears?from=2026-11-01&to=2026-11-30', {
        headers: { Cookie: cookie },
      });
      const body = (await response.json()) as {
        wears: Array<{ sneakerId: string; wornOn: string; brand: string; model: string }>;
      };

      expect(body.wears).toEqual([
        expect.objectContaining({
          sneakerId: sneaker.id,
          wornOn: '2026-11-05',
          brand: 'Nike',
          model: 'Dunk Low',
        }),
      ]);
    });

    test('does not let users log or see wears for another user', async () => {
      const owner = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const other = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(owner.cookie, 'worn');
      await logWear(owner.cookie, sneaker.id, '2026-11-01');

      const logResponse = await logWear(other.cookie, sneaker.id, '2026-11-02');
      const listResponse = await app.request('/api/wears?from=2026-11-01&to=2026-11-30', {
        headers: { Cookie: other.cookie },
      });
      const listBody = (await listResponse.json()) as { wears: unknown[] };

      expect(logResponse.status).toBe(404);
      expect(listBody.wears).toEqual([]);
    });

    test('records audit events for wears', async () => {
      const { cookie } = await registerTestUser(app, `wear-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie, 'worn');
      await logWear(cookie, sneaker.id, '2026-11-01');
      await removeWear(cookie, sneaker.id, '2026-11-01');

      const response = await app.request('/api/audit', { headers: { Cookie: cookie } });
      const body = (await response.json()) as { events: Array<{ action: string }> };
      const actions = body.events.map((event) => event.action);

      expect(actions).toContain('sneaker.worn');
      expect(actions).toContain('sneaker.wear_removed');
    });
  });

  describe('retiring pairs', () => {
    type RetireSneaker = {
      id: string;
      departureType: string | null;
      departedOn: string | null;
      salePrice: number | null;
      departureNotes: string | null;
      realizedGainLoss: number | null;
      wearCount: number;
    };

    async function createSneaker(cookie: string, overrides: Record<string, unknown> = {}) {
      const response = await app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          brand: 'Nike',
          model: 'Dunk Low',
          size: 10,
          condition: 'worn',
          purchasePrice: 180,
          ...overrides,
        }),
      });
      const body = (await response.json()) as { sneaker: RetireSneaker };
      return body.sneaker;
    }

    function retire(cookie: string, sneakerId: string, body: Record<string, unknown>) {
      return app.request(`/api/sneakers/${sneakerId}/retire`, {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }

    function restore(cookie: string, sneakerId: string) {
      return app.request(`/api/sneakers/${sneakerId}/restore`, {
        method: 'POST',
        headers: { Cookie: cookie },
      });
    }

    async function list(cookie: string, query = '') {
      const response = await app.request(`/api/sneakers${query}`, { headers: { Cookie: cookie } });
      const body = (await response.json()) as { sneakers: RetireSneaker[] };
      return body.sneakers;
    }

    test('retires a sold pair and reports the realized gain', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);

      const response = await retire(cookie, sneaker.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250,
        notes: 'Sold on eBay',
      });
      const body = (await response.json()) as { sneaker: RetireSneaker };

      expect(response.status).toBe(200);
      expect(body.sneaker).toMatchObject({
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250,
        departureNotes: 'Sold on eBay',
        realizedGainLoss: 70,
      });
    });

    test('requires a sale price for sold pairs and refuses one for gifted pairs', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);

      const missingPrice = await retire(cookie, sneaker.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
      });
      const giftedWithPrice = await retire(cookie, sneaker.id, {
        departureType: 'gifted',
        departedOn: '2025-03-01',
        salePrice: 50,
      });
      const donatedWithPrice = await retire(cookie, sneaker.id, {
        departureType: 'donated',
        departedOn: '2025-03-01',
        salePrice: 50,
      });

      expect(missingPrice.status).toBe(400);
      expect(giftedWithPrice.status).toBe(400);
      expect(donatedWithPrice.status).toBe(400);
      expect((await list(cookie))[0]?.departureType).toBeNull();
    });

    test('accepts each departure type', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);

      for (const departureType of ['sold', 'donated', 'gifted', 'traded', 'lost', 'other']) {
        const sneaker = await createSneaker(cookie);
        const response = await retire(cookie, sneaker.id, {
          departureType,
          departedOn: '2025-03-01',
          ...(departureType === 'sold' || departureType === 'traded' ? { salePrice: 100 } : {}),
        });

        expect(response.status).toBe(200);
      }
    });

    test('lists active pairs by default and retired pairs on request', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const keeper = await createSneaker(cookie, { model: 'Keeper' });
      const sold = await createSneaker(cookie, { model: 'Sold pair' });
      const gifted = await createSneaker(cookie, { model: 'Gifted pair' });
      await retire(cookie, sold.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250,
      });
      await retire(cookie, gifted.id, { departureType: 'gifted', departedOn: '2025-04-01' });

      expect((await list(cookie)).map((row) => row.id)).toEqual([keeper.id]);
      expect(
        (await list(cookie, '?status=retired&sort=departed_on&order=desc')).map((row) => row.id),
      ).toEqual([gifted.id, sold.id]);
      expect(
        (await list(cookie, '?status=retired&departureType=sold')).map((row) => row.id),
      ).toEqual([sold.id]);
      expect((await list(cookie, '?status=all')).map((row) => row.id).sort()).toEqual(
        [keeper.id, sold.id, gifted.id].sort(),
      );
      expect(await list(cookie, '?search=Gifted')).toEqual([]);
    });

    test('leaves retired pairs out of the collection summary', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      await createSneaker(cookie, { purchasePrice: 100 });
      const sold = await createSneaker(cookie, { purchasePrice: 300 });
      await retire(cookie, sold.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 350,
      });

      const response = await app.request('/api/stats', { headers: { Cookie: cookie } });
      const body = (await response.json()) as {
        stats: { count: number; totalSpend: number };
      };

      expect(body.stats.count).toBe(1);
      expect(body.stats.totalSpend).toBe(100);
    });

    test('refuses new wears on retired pairs and keeps the old ones', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);
      await app.request(`/api/wears/${sneaker.id}`, {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ wornOn: '2025-02-01' }),
      });
      await retire(cookie, sneaker.id, { departureType: 'gifted', departedOn: '2025-03-01' });

      const wearResponse = await app.request(`/api/wears/${sneaker.id}`, {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ wornOn: '2025-03-02' }),
      });
      const calendarResponse = await app.request('/api/wears?from=2025-02-01&to=2025-03-31', {
        headers: { Cookie: cookie },
      });
      const calendar = (await calendarResponse.json()) as { wears: Array<{ wornOn: string }> };
      const detailResponse = await app.request(`/api/sneakers/${sneaker.id}`, {
        headers: { Cookie: cookie },
      });
      const detail = (await detailResponse.json()) as { sneaker: RetireSneaker };

      expect(wearResponse.status).toBe(409);
      expect(calendar.wears.map((wear) => wear.wornOn)).toEqual(['2025-02-01']);
      expect(detail.sneaker.wearCount).toBe(1);
    });

    test('restores a retired pair and clears the departure fields', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);
      await retire(cookie, sneaker.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250,
        notes: 'Sold on eBay',
      });

      const response = await restore(cookie, sneaker.id);
      const body = (await response.json()) as { sneaker: RetireSneaker };

      expect(response.status).toBe(200);
      expect(body.sneaker).toMatchObject({
        departureType: null,
        departedOn: null,
        salePrice: null,
        departureNotes: null,
        realizedGainLoss: null,
      });
      expect((await list(cookie)).map((row) => row.id)).toEqual([sneaker.id]);
    });

    test('returns 409 when retiring a retired pair or restoring an active one', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);

      expect((await restore(cookie, sneaker.id)).status).toBe(409);

      await retire(cookie, sneaker.id, { departureType: 'lost', departedOn: '2025-03-01' });

      expect(
        (await retire(cookie, sneaker.id, { departureType: 'lost', departedOn: '2025-03-02' }))
          .status,
      ).toBe(409);
    });

    test('does not let users retire or restore another user’s pair', async () => {
      const owner = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const other = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(owner.cookie);

      const retireResponse = await retire(other.cookie, sneaker.id, {
        departureType: 'gifted',
        departedOn: '2025-03-01',
      });
      await retire(owner.cookie, sneaker.id, { departureType: 'gifted', departedOn: '2025-03-01' });
      const restoreResponse = await restore(other.cookie, sneaker.id);

      expect(retireResponse.status).toBe(404);
      expect(restoreResponse.status).toBe(404);
      expect((await list(owner.cookie, '?status=retired')).map((row) => row.id)).toEqual([
        sneaker.id,
      ]);
    });

    test('requires authentication', async () => {
      const id = '11111111-1111-4111-8111-111111111111';
      const retireResponse = await app.request(`/api/sneakers/${id}/retire`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ departureType: 'lost', departedOn: '2025-03-01' }),
      });
      const restoreResponse = await app.request(`/api/sneakers/${id}/restore`, { method: 'POST' });

      expect(retireResponse.status).toBe(401);
      expect(restoreResponse.status).toBe(401);
    });

    test('records audit events without the sale price or notes', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);
      await retire(cookie, sneaker.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 250,
        notes: 'Private note',
      });
      await restore(cookie, sneaker.id);

      const response = await app.request('/api/audit', { headers: { Cookie: cookie } });
      const body = (await response.json()) as {
        events: Array<{ action: string; metadata: Record<string, unknown> | null }>;
      };
      const retired = body.events.find((event) => event.action === 'sneaker.retired');
      const restored = body.events.find((event) => event.action === 'sneaker.restored');

      expect(retired?.metadata).toEqual({
        brand: 'Nike',
        model: 'Dunk Low',
        departureType: 'sold',
      });
      expect(restored?.metadata).toEqual({ brand: 'Nike', model: 'Dunk Low' });
      expect(JSON.stringify(body.events)).not.toContain('Private note');
      expect(JSON.stringify(body.events)).not.toContain('250');
    });

    test('reports realized gains separately in analytics and drops retired pairs from counts', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      await createSneaker(cookie);
      const sold = await createSneaker(cookie, { model: 'Sold pair', purchasePrice: 200 });
      await retire(cookie, sold.id, {
        departureType: 'sold',
        departedOn: '2025-03-01',
        salePrice: 260,
      });

      const response = await app.request('/api/stats/analytics', { headers: { Cookie: cookie } });
      const body = (await response.json()) as {
        analytics: {
          totalPairs: number;
          realized: { totalGainLoss: number | null; soldCount: number };
        };
      };

      expect(body.analytics.totalPairs).toBe(1);
      expect(body.analytics.realized.soldCount).toBe(1);
      expect(body.analytics.realized.totalGainLoss).toBe(60);
    });

    test('still deletes a retired pair permanently', async () => {
      const { cookie } = await registerTestUser(app, `retire-${crypto.randomUUID()}@example.com`);
      const sneaker = await createSneaker(cookie);
      await retire(cookie, sneaker.id, { departureType: 'lost', departedOn: '2025-03-01' });

      const response = await app.request(`/api/sneakers/${sneaker.id}`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });

      expect(response.status).toBe(200);
      expect(await list(cookie, '?status=all')).toEqual([]);
    });
  });

  describe('reps', () => {
    type RepSneaker = {
      id: string;
      isReplica: boolean;
      replicaBatch: string | null;
      currentMarketPrice: number | null;
      manualMarketValue: number | null;
      gainLoss: number | null;
    };

    const json = (cookie: string) => ({ Cookie: cookie, 'Content-Type': 'application/json' });

    async function signUp(replicasEnabled: boolean) {
      const { cookie } = await registerTestUser(app, `reps-${crypto.randomUUID()}@example.com`);

      if (replicasEnabled) {
        const response = await app.request('/api/settings', {
          method: 'PATCH',
          headers: json(cookie),
          body: JSON.stringify({ replicasEnabled: true }),
        });
        expect(response.status).toBe(200);
      }

      return cookie;
    }

    function createCustom(cookie: string, body: Record<string, unknown> = {}) {
      return app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: json(cookie),
        body: JSON.stringify({
          brand: 'Nike',
          model: 'Air Jordan 4',
          size: 10,
          condition: 'deadstock',
          purchasePrice: 90,
          ...body,
        }),
      });
    }

    async function createRep(cookie: string, body: Record<string, unknown> = {}) {
      const response = await createCustom(cookie, {
        isReplica: true,
        replicaBatch: 'LJR',
        ...body,
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as { sneaker: RepSneaker }).sneaker;
    }

    function patch(cookie: string, id: string, body: Record<string, unknown>) {
      return app.request(`/api/sneakers/${id}`, {
        method: 'PATCH',
        headers: json(cookie),
        body: JSON.stringify(body),
      });
    }

    function mockCatalogProduct() {
      mockIsKicksdbConfigured.mockReturnValue(true);
      mockGetStockxProduct.mockImplementation(() =>
        Promise.resolve({
          data: {
            data: {
              slug: 'aj4-military-black',
              title: 'Jordan 4 Military Black',
              brand: 'Jordan',
              model: 'Jordan 4',
              primary_title: 'Jordan 4',
              secondary_title: 'Military Black',
              sku: 'DH6927-111',
              image: null,
              gallery: [],
              gallery_360: [],
              traits: [],
              variants: [
                {
                  id: 'variant-10',
                  size: '10',
                  size_type: 'us m',
                  prices: [{ price: 300, type: 'standard' }],
                },
              ],
            },
          },
          error: null,
          response: { status: 200 },
        }),
      );
    }

    test('turns rep tracking on and off in settings and reports it in the session', async () => {
      const cookie = await signUp(false);
      const me = async () =>
        (
          (await (await app.request('/api/auth/me', { headers: { Cookie: cookie } })).json()) as {
            user: { replicasEnabled: boolean };
          }
        ).user.replicasEnabled;

      expect(await me()).toBe(false);

      await app.request('/api/settings', {
        method: 'PATCH',
        headers: json(cookie),
        body: JSON.stringify({ replicasEnabled: true }),
      });
      expect(await me()).toBe(true);
    });

    test('refuses a rep while rep tracking is off and adds one when it is on', async () => {
      const off = await signUp(false);
      const refused = await createCustom(off, { isReplica: true });
      expect(refused.status).toBe(422);
      expect(await refused.json()).toEqual({
        error: 'Turn on rep tracking in settings to mark a pair as a rep',
      });

      const on = await signUp(true);
      const rep = await createRep(on, { replicaBatch: ' LJR ' });
      expect(rep).toMatchObject({ isReplica: true, replicaBatch: 'LJR', currentMarketPrice: null });
    });

    test('stores no batch for a pair that is not a rep', async () => {
      const cookie = await signUp(true);
      const response = await createCustom(cookie, { replicaBatch: 'LJR' });
      const { sneaker } = (await response.json()) as { sneaker: RepSneaker };

      expect(sneaker).toMatchObject({ isReplica: false, replicaBatch: null });
    });

    test('adds a rep from the catalog without a market price and keeps matching grails', async () => {
      mockCatalogProduct();
      const cookie = await signUp(true);
      await app.request('/api/wishlist/custom', {
        method: 'POST',
        headers: json(cookie),
        body: JSON.stringify({ brand: 'Jordan', model: 'Jordan 4', colorway: 'Military Black' }),
      });

      const response = await app.request('/api/sneakers/from-catalog', {
        method: 'POST',
        headers: json(cookie),
        body: JSON.stringify({
          catalogSource: 'kicksdb:stockx',
          catalogId: 'aj4-military-black',
          size: 10,
          condition: 'deadstock',
          isReplica: true,
          replicaBatch: 'PK',
        }),
      });

      expect(response.status).toBe(201);
      const body = (await response.json()) as { sneaker: RepSneaker; clearedGrails?: unknown };
      expect(body.sneaker).toMatchObject({
        isReplica: true,
        replicaBatch: 'PK',
        currentMarketPrice: null,
        gainLoss: null,
      });
      expect(body.clearedGrails).toBeUndefined();

      const grails = (await (
        await app.request('/api/wishlist', { headers: { Cookie: cookie } })
      ).json()) as { items: unknown[] };
      expect(grails.items).toHaveLength(1);

      const history = (await (
        await app.request(`/api/sneakers/${body.sneaker.id}/price-history`, {
          headers: { Cookie: cookie },
        })
      ).json()) as { history: unknown[] };
      expect(history.history).toEqual([]);
    });

    test('refuses a rep from the catalog while rep tracking is off', async () => {
      mockCatalogProduct();
      const cookie = await signUp(false);

      const response = await app.request('/api/sneakers/from-catalog', {
        method: 'POST',
        headers: json(cookie),
        body: JSON.stringify({
          catalogSource: 'kicksdb:stockx',
          catalogId: 'aj4-military-black',
          size: 10,
          condition: 'deadstock',
          isReplica: true,
        }),
      });

      expect(response.status).toBe(422);
    });

    test('makes a pair a rep, clears its manual value and refuses a new one', async () => {
      const cookie = await signUp(true);
      const created = (await (await createCustom(cookie)).json()) as { sneaker: RepSneaker };
      await patch(cookie, created.sneaker.id, { manualMarketValue: 200 });

      const madeRep = await patch(cookie, created.sneaker.id, {
        isReplica: true,
        replicaBatch: 'GX',
      });
      expect(madeRep.status).toBe(200);
      expect(((await madeRep.json()) as { sneaker: RepSneaker }).sneaker).toMatchObject({
        isReplica: true,
        replicaBatch: 'GX',
        manualMarketValue: null,
        currentMarketPrice: null,
      });

      const refused = await patch(cookie, created.sneaker.id, { manualMarketValue: 150 });
      expect(refused.status).toBe(422);
      expect(await refused.json()).toEqual({ error: 'Reps have no market value' });

      const audit = (await (
        await app.request('/api/audit', { headers: { Cookie: cookie } })
      ).json()) as { events: Array<{ action: string; metadata: Record<string, unknown> }> };
      const flagged = audit.events.find(
        (event) => event.action === 'sneaker.updated' && event.metadata.isReplica === true,
      );
      expect(flagged?.metadata).toEqual({ brand: 'Nike', model: 'Air Jordan 4', isReplica: true });
    });

    test('lets an owner with rep tracking off make a rep authentic but not the reverse', async () => {
      const cookie = await signUp(true);
      const rep = await createRep(cookie);
      const other = (await (await createCustom(cookie)).json()) as { sneaker: RepSneaker };
      await app.request('/api/settings', {
        method: 'PATCH',
        headers: json(cookie),
        body: JSON.stringify({ replicasEnabled: false }),
      });

      expect((await patch(cookie, other.sneaker.id, { isReplica: true })).status).toBe(422);

      const restored = await patch(cookie, rep.id, { isReplica: false });
      expect(restored.status).toBe(200);
      expect(((await restored.json()) as { sneaker: RepSneaker }).sneaker).toMatchObject({
        isReplica: false,
        replicaBatch: null,
      });
    });

    test('refuses selling or trading a rep and allows other departures', async () => {
      const cookie = await signUp(true);
      const rep = await createRep(cookie);
      const retire = (body: Record<string, unknown>) =>
        app.request(`/api/sneakers/${rep.id}/retire`, {
          method: 'POST',
          headers: json(cookie),
          body: JSON.stringify({ departedOn: '2025-03-01', ...body }),
        });

      const sold = await retire({ departureType: 'sold', salePrice: 50 });
      expect(sold.status).toBe(422);
      expect(await sold.json()).toEqual({ error: 'Reps cannot be sold or traded' });
      expect((await retire({ departureType: 'traded' })).status).toBe(422);
      expect((await retire({ departureType: 'gifted' })).status).toBe(200);
    });

    test('filters the list by authenticity', async () => {
      const cookie = await signUp(true);
      const rep = await createRep(cookie);
      const authentic = (await (await createCustom(cookie)).json()) as { sneaker: RepSneaker };
      const ids = async (query: string) =>
        (
          (await (
            await app.request(`/api/sneakers${query}`, { headers: { Cookie: cookie } })
          ).json()) as { sneakers: RepSneaker[] }
        ).sneakers.map((sneaker) => sneaker.id);

      expect((await ids('')).sort()).toEqual([rep.id, authentic.sneaker.id].sort());
      expect(await ids('?authenticity=replica')).toEqual([rep.id]);
      expect(await ids('?authenticity=authentic')).toEqual([authentic.sneaker.id]);
      expect(await ids('?search=LJR')).toEqual([rep.id]);
    });

    test('counts reps in pairs and spend, not in market value', async () => {
      const cookie = await signUp(true);
      await createRep(cookie, { purchasePrice: 90 });
      const authentic = (await (await createCustom(cookie, { purchasePrice: 200 })).json()) as {
        sneaker: RepSneaker;
      };
      await patch(cookie, authentic.sneaker.id, { manualMarketValue: 250 });

      const stats = (await (
        await app.request('/api/stats', { headers: { Cookie: cookie } })
      ).json()) as { stats: Record<string, unknown> };
      expect(stats.stats).toMatchObject({
        count: 2,
        totalSpend: 290,
        totalMarketValue: 250,
        totalGainLoss: 50,
        replicaCount: 1,
      });

      const analytics = (await (
        await app.request('/api/stats/analytics', { headers: { Cookie: cookie } })
      ).json()) as { analytics: { authenticity: unknown; totalPairs: number } };
      expect(analytics.analytics.totalPairs).toBe(2);
      expect(analytics.analytics.authenticity).toEqual({ authentic: 1, replica: 1 });
    });

    test('hides rep counts when rep tracking is off', async () => {
      const cookie = await signUp(false);
      await createCustom(cookie);

      const stats = (await (
        await app.request('/api/stats', { headers: { Cookie: cookie } })
      ).json()) as { stats: { replicaCount: unknown } };
      expect(stats.stats.replicaCount).toBeNull();

      const analytics = (await (
        await app.request('/api/stats/analytics', { headers: { Cookie: cookie } })
      ).json()) as { analytics: { authenticity: unknown } };
      expect(analytics.analytics.authenticity).toBeNull();
    });

    test('exports the rep flag and batch with no market value', async () => {
      const cookie = await signUp(true);
      await createRep(cookie);
      await createCustom(cookie, { model: 'Dunk Low' });

      const response = await app.request('/api/sneakers/export?format=csv', {
        headers: { Cookie: cookie },
      });
      const lines = (await response.text()).split('\r\n');

      expect(lines[1]).toStartWith('Nike,Air Jordan 4,,,,10,deadstock,90,,,,USD,0,,,');
      expect(lines[1]).toEndWith(',true,LJR,');
      expect(lines[2]).toEndWith(',false,,');
    });
  });

  describe('locations', () => {
    type LocationSneaker = { id: string; location: { id: string; name: string } | null };

    function send(cookie: string, method: string, path: string, body?: unknown) {
      return app.request(path, {
        method,
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    }

    async function signUp() {
      return (await registerTestUser(app, `location-${crypto.randomUUID()}@example.com`)).cookie;
    }

    async function addLocation(cookie: string, name: string) {
      const response = await send(cookie, 'POST', '/api/locations', { name });
      expect(response.status).toBe(201);
      return ((await response.json()) as { location: { id: string; name: string } }).location;
    }

    async function addPair(cookie: string, body: Record<string, unknown> = {}) {
      const response = await send(cookie, 'POST', '/api/sneakers/custom', {
        brand: 'Nike',
        model: 'Dunk Low',
        size: 10,
        condition: 'worn',
        ...body,
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as { sneaker: LocationSneaker }).sneaker;
    }

    async function getPair(cookie: string, id: string) {
      const response = await send(cookie, 'GET', `/api/sneakers/${id}`);
      return ((await response.json()) as { sneaker: LocationSneaker }).sneaker;
    }

    async function listIds(cookie: string, location: string) {
      const response = await send(cookie, 'GET', `/api/sneakers?location=${location}`);
      return ((await response.json()) as { sneakers: LocationSneaker[] }).sneakers.map(
        (sneaker) => sneaker.id,
      );
    }

    test('requires authentication', async () => {
      expect((await app.request('/api/locations')).status).toBe(401);
    });

    test('lists locations by name and refuses a duplicate name in any case', async () => {
      const cookie = await signUp();
      const shelf = await addLocation(cookie, 'shelf');
      const closet = await addLocation(cookie, 'Closet');

      expect((await send(cookie, 'POST', '/api/locations', { name: 'SHELF' })).status).toBe(409);
      expect(
        (await send(cookie, 'PATCH', `/api/locations/${closet.id}`, { name: 'Shelf' })).status,
      ).toBe(409);
      // A change of case only is not a duplicate of itself.
      expect(
        (await send(cookie, 'PATCH', `/api/locations/${shelf.id}`, { name: 'Shelf' })).status,
      ).toBe(200);

      const response = await send(cookie, 'GET', '/api/locations');
      expect(await response.json()).toEqual({
        locations: [closet, { id: shelf.id, name: 'Shelf' }],
      });

      // Another user can use the same name.
      await addLocation(await signUp(), 'Shelf');
    });

    test('sets, changes, renames and clears the location of a pair', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      const garage = await addLocation(cookie, 'Garage');
      const pair = await addPair(cookie, { locationId: closet.id });
      const path = `/api/sneakers/${pair.id}`;

      expect(pair.location).toEqual(closet);

      await send(cookie, 'PATCH', path, { locationId: garage.id });
      await send(cookie, 'PATCH', `/api/locations/${garage.id}`, { name: 'Attic' });
      // An update without the field keeps the location.
      await send(cookie, 'PATCH', path, { notes: 'Boxed' });
      expect((await getPair(cookie, pair.id)).location).toEqual({ id: garage.id, name: 'Attic' });

      await send(cookie, 'PATCH', path, { locationId: null });
      expect((await getPair(cookie, pair.id)).location).toBeNull();
    });

    test('filters pairs by location and by no location', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      const stored = await addPair(cookie, { locationId: closet.id });
      const loose = await addPair(cookie);

      expect(await listIds(cookie, closet.id)).toEqual([stored.id]);
      expect(await listIds(cookie, 'none')).toEqual([loose.id]);
      expect((await send(cookie, 'GET', '/api/sneakers?location=closet')).status).toBe(400);
    });

    test('keeps the pairs when their location is deleted', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      const pair = await addPair(cookie, { locationId: closet.id });

      expect((await send(cookie, 'DELETE', `/api/locations/${closet.id}`)).status).toBe(200);
      expect((await send(cookie, 'DELETE', `/api/locations/${closet.id}`)).status).toBe(404);
      expect((await getPair(cookie, pair.id)).location).toBeNull();
    });

    test('does not let users change or use the location of another user', async () => {
      const owner = await signUp();
      const other = await signUp();
      const closet = await addLocation(owner, 'Closet');
      const pair = await addPair(other);
      const path = `/api/locations/${closet.id}`;

      expect((await send(other, 'PATCH', path, { name: 'Mine' })).status).toBe(404);
      expect((await send(other, 'DELETE', path)).status).toBe(404);
      expect(
        (await send(other, 'PATCH', `/api/sneakers/${pair.id}`, { locationId: closet.id })).status,
      ).toBe(422);
      expect(
        (
          await send(other, 'POST', '/api/sneakers/custom', {
            brand: 'Nike',
            model: 'Dunk Low',
            size: 10,
            condition: 'worn',
            locationId: closet.id,
          })
        ).status,
      ).toBe(422);
    });

    test('clears the location when a pair is retired and does not restore it', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      const pair = await addPair(cookie, { locationId: closet.id });
      const path = `/api/sneakers/${pair.id}`;

      await send(cookie, 'POST', `${path}/retire`, {
        departureType: 'gifted',
        departedOn: '2025-03-01',
      });
      expect((await getPair(cookie, pair.id)).location).toBeNull();
      expect((await send(cookie, 'PATCH', path, { locationId: closet.id })).status).toBe(422);

      await send(cookie, 'POST', `${path}/restore`);
      expect((await getPair(cookie, pair.id)).location).toBeNull();
    });

    test('sets the location when a grail moves to the collection', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      const created = (await (
        await send(cookie, 'POST', '/api/wishlist/custom', { brand: 'Nike', model: 'Mag' })
      ).json()) as { item: { id: string } };
      const path = `/api/wishlist/${created.item.id}/move-to-collection`;
      const body = { size: 10, condition: 'worn' };

      expect(
        (await send(cookie, 'POST', path, { ...body, locationId: crypto.randomUUID() })).status,
      ).toBe(422);

      const response = await send(cookie, 'POST', path, { ...body, locationId: closet.id });
      expect(response.status).toBe(201);
      expect(((await response.json()) as { sneaker: LocationSneaker }).sneaker.location).toEqual(
        closet,
      );
    });

    test('counts pairs per location in analytics, without retired pairs', async () => {
      const cookie = await signUp();
      const locations = async () => {
        const response = await send(cookie, 'GET', '/api/stats/analytics');
        return ((await response.json()) as { analytics: { locations: unknown } }).analytics
          .locations;
      };

      await addPair(cookie);
      expect(await locations()).toEqual([]);

      const closet = await addLocation(cookie, 'Closet');
      await addPair(cookie, { locationId: closet.id });
      const retired = await addPair(cookie, { locationId: closet.id });
      await send(cookie, 'POST', `/api/sneakers/${retired.id}/retire`, {
        departureType: 'gifted',
        departedOn: '2025-03-01',
      });

      expect(await locations()).toEqual([
        { type: 'location', name: 'Closet', count: 1 },
        { type: 'none', name: null, count: 1 },
      ]);
    });

    test('exports the location name and keeps it out of the activity log', async () => {
      const cookie = await signUp();
      const closet = await addLocation(cookie, 'Closet');
      await addPair(cookie, { locationId: closet.id });

      const csv = await (await send(cookie, 'GET', '/api/sneakers/export?format=csv')).text();
      expect(csv.split('\r\n')[1]).toEndWith(',false,,Closet');

      const audit = await (await send(cookie, 'GET', '/api/audit')).text();
      expect(audit).not.toContain('Closet');
    });
  });

  describe('CSV export', () => {
    const HEADER =
      'brand,model,colorway,nickname,sku,size,condition,purchase_price,purchase_date,release_date,market_value,market_value_currency,wear_count,last_worn,notes,added_at,is_replica,replica_batch,location';

    function createSneaker(cookie: string, body: Record<string, unknown>) {
      return app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ size: 10, condition: 'worn', ...body }),
      });
    }

    /** `Response.text()` drops a leading BOM, so read the bytes and keep it. */
    async function readCsv(response: Response) {
      const bytes = new Uint8Array(await response.arrayBuffer());
      const hasBom = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf;

      return { hasBom, text: new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes) };
    }

    function exportCsv(cookie?: string) {
      return app.request('/api/sneakers/export?format=csv', {
        headers: cookie ? { Cookie: cookie } : {},
      });
    }

    test('requires a session', async () => {
      const response = await exportCsv();

      expect(response.status).toBe(401);
    });

    test('returns only the header row for an empty collection', async () => {
      const { cookie } = await registerTestUser(app, `export-${crypto.randomUUID()}@example.com`);

      const response = await exportCsv(cookie);

      expect(response.status).toBe(200);
      expect(response.headers.get('content-type')).toBe('text/csv; charset=utf-8');
      expect(response.headers.get('content-disposition')).toMatch(
        /^attachment; filename="kixvault-export-\d{4}-\d{2}-\d{2}\.csv"$/,
      );
      expect(await readCsv(response)).toEqual({ hasBom: true, text: `\uFEFF${HEADER}\r\n` });
    });

    test('exports only the signed-in user pairs, oldest first, with safe escaping', async () => {
      const owner = await registerTestUser(app, `export-${crypto.randomUUID()}@example.com`);
      const other = await registerTestUser(app, `export-${crypto.randomUUID()}@example.com`);

      await createSneaker(owner.cookie, {
        brand: 'Nike',
        model: 'Dunk Low',
        colorway: 'Panda, "classic"',
        purchasePrice: 180,
        purchaseDate: '2025-02-01',
        notes: '=HYPERLINK("http://evil.example")',
      });
      const second = (await (
        await createSneaker(owner.cookie, { brand: 'Adidas', model: 'Samba 東京', size: 9.5 })
      ).json()) as { sneaker: { id: string } };
      await createSneaker(other.cookie, { brand: 'Puma', model: 'Suede' });
      await app.request(`/api/wears/${second.sneaker.id}`, {
        method: 'POST',
        headers: { Cookie: owner.cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ wornOn: '2025-03-01' }),
      });

      const { text } = await readCsv(await exportCsv(owner.cookie));
      const lines = text.replace('\uFEFF', '').split('\r\n');

      expect(lines[0]).toBe(HEADER);
      expect(lines).toHaveLength(4);
      expect(lines[1]).toStartWith(
        'Nike,Dunk Low,"Panda, ""classic""",,,10,worn,180,2025-02-01,,,USD,0,,',
      );
      expect(lines[1]).toContain("'=HYPERLINK");
      expect(lines[2]).toStartWith('Adidas,Samba 東京,,,,9.5,worn,,,,,USD,1,2025-03-01,,');
      expect(lines[3]).toBe('');
      expect(text).not.toContain('Puma');
      expect(text).not.toContain('null');
    });

    test('leaves retired pairs out and records an audit event without sneaker data', async () => {
      const { cookie } = await registerTestUser(app, `export-${crypto.randomUUID()}@example.com`);
      const created = (await (
        await createSneaker(cookie, { brand: 'Nike', model: 'Dunk Low' })
      ).json()) as { sneaker: { id: string } };
      await app.request(`/api/sneakers/${created.sneaker.id}/retire`, {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ departureType: 'gifted', departedOn: '2025-03-01' }),
      });

      const { text } = await readCsv(await exportCsv(cookie));
      expect(text).toBe(`\uFEFF${HEADER}\r\n`);

      const audit = (await (
        await app.request('/api/audit', { headers: { Cookie: cookie } })
      ).json()) as {
        events: Array<{ action: string; resourceId: string | null; metadata: unknown }>;
      };
      const event = audit.events.find((e) => e.action === 'sneakers.export');
      expect(event).toBeDefined();
      expect(event?.resourceId).toBeNull();
      expect(event?.metadata).toEqual({ format: 'csv' });
    });
  });

  describe('notifications', () => {
    type NotificationsBody = {
      notifications: Array<{ id: string; type: string; readAt: string | null }>;
      unreadCount: number;
    };

    async function listNotifications(cookie: string) {
      const response = await app.request('/api/notifications', { headers: { Cookie: cookie } });
      expect(response.status).toBe(200);
      return (await response.json()) as NotificationsBody;
    }

    test('requires authentication', async () => {
      const response = await app.request('/api/notifications');

      expect(response.status).toBe(401);
    });

    test('sends a welcome notification on register and marks it read', async () => {
      const { cookie } = await registerTestUser(app, `notify-${crypto.randomUUID()}@example.com`);

      const before = await listNotifications(cookie);
      expect(before.unreadCount).toBe(1);
      expect(before.notifications).toHaveLength(1);
      expect(before.notifications[0]?.type).toBe('welcome');
      expect(before.notifications[0]?.readAt).toBeNull();

      const id = before.notifications[0]?.id ?? '';
      const markRead = await app.request(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: { Cookie: cookie },
      });
      expect(markRead.status).toBe(204);

      // Marking it again is still a success.
      const markAgain = await app.request(`/api/notifications/${id}/read`, {
        method: 'POST',
        headers: { Cookie: cookie },
      });
      expect(markAgain.status).toBe(204);

      const after = await listNotifications(cookie);
      expect(after.unreadCount).toBe(0);
      expect(after.notifications[0]?.readAt).not.toBeNull();
    });

    test('keeps notifications private to their owner', async () => {
      const { cookie: ownerCookie } = await registerTestUser(
        app,
        `notify-owner-${crypto.randomUUID()}@example.com`,
      );
      const { cookie: otherCookie } = await registerTestUser(
        app,
        `notify-other-${crypto.randomUUID()}@example.com`,
      );
      const ownerId = (await listNotifications(ownerCookie)).notifications[0]?.id ?? '';

      const response = await app.request(`/api/notifications/${ownerId}/read`, {
        method: 'POST',
        headers: { Cookie: otherCookie },
      });
      expect(response.status).toBe(404);

      const readAll = await app.request('/api/notifications/read-all', {
        method: 'POST',
        headers: { Cookie: otherCookie },
      });
      expect(readAll.status).toBe(204);
      expect((await listNotifications(otherCookie)).unreadCount).toBe(0);
      expect((await listNotifications(ownerCookie)).unreadCount).toBe(1);
    });

    test('prunes notifications older than three months', async () => {
      const { cookie } = await registerTestUser(
        app,
        `notify-prune-${crypto.randomUUID()}@example.com`,
      );
      const { pruneOldNotifications } = await import('../lib/notifications');

      expect(await pruneOldNotifications()).toBe(0);

      const fourMonthsLater = new Date();
      fourMonthsLater.setUTCMonth(fourMonthsLater.getUTCMonth() + 4);
      expect(await pruneOldNotifications(fourMonthsLater)).toBe(1);
      expect((await listNotifications(cookie)).notifications).toHaveLength(0);
    });
  });

  describe('wear reminders', () => {
    type ReminderNotification = {
      id: string;
      type: string;
      data: Record<string, unknown>;
      images: Array<{ sneakerId: string; url: string }>;
    };

    function daysFromNow(days: number) {
      return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    }

    async function runReminders(days: number) {
      const { runWearReminders } = await import('../lib/wear-reminders');
      return runWearReminders(daysFromNow(days));
    }

    async function reminders(cookie: string) {
      const response = await app.request('/api/notifications', { headers: { Cookie: cookie } });
      const body = (await response.json()) as { notifications: ReminderNotification[] };
      return body.notifications.filter((item) => item.type !== 'welcome');
    }

    async function createPair(cookie: string, model = 'Dunk Low') {
      const response = await app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand: 'Nike', model, size: 10, condition: 'deadstock' }),
      });
      expect(response.status).toBe(201);
      return ((await response.json()) as { sneaker: { id: string } }).sneaker.id;
    }

    async function withDb<T>(run: (db: ReturnType<typeof drizzle>) => Promise<T>) {
      const client = postgres(connectionString, { max: 1 });
      try {
        return await run(drizzle(client));
      } finally {
        await client.end({ timeout: 5 });
      }
    }

    test('reminds once per period and waits again after a new wear', async () => {
      const { cookie } = await registerTestUser(app, `remind-${crypto.randomUUID()}@example.com`);
      const sneakerId = await createPair(cookie);

      expect((await runReminders(89)).notifications).toBe(0);
      expect(await runReminders(90)).toEqual({ notifications: 1, pairs: 1 });

      const [reminder] = await reminders(cookie);
      expect(reminder?.type).toBe('wear_reminder');
      expect(reminder?.data).toEqual({ sneakerId, label: 'Nike Dunk Low', lastWornOn: null });

      // Not again until N more days pass.
      expect((await runReminders(179)).notifications).toBe(0);
      expect((await runReminders(180)).notifications).toBe(1);

      // A newer wear moves the next reminder to N days after that wear.
      const wornOn = daysFromNow(200).toISOString().slice(0, 10);
      const userId = await withDb(async (db) => {
        const [row] = await db
          .select({ userId: sneakers.userId })
          .from(sneakers)
          .where(eq(sneakers.id, sneakerId));
        return row?.userId ?? '';
      });
      await withDb((db) => db.insert(sneakerWears).values({ sneakerId, userId, wornOn }));

      expect((await runReminders(289)).notifications).toBe(0);
      expect((await runReminders(290)).notifications).toBe(1);
      expect((await reminders(cookie))[0]?.data.lastWornOn).toBe(wornOn);
    });

    test('bundles more than 3 pairs and skips retired pairs', async () => {
      const { cookie } = await registerTestUser(app, `bundle-${crypto.randomUUID()}@example.com`);
      const ids = [];
      for (const model of ['One', 'Two', 'Three', 'Four', 'Five']) {
        ids.push(await createPair(cookie, model));
      }
      const retiredId = ids.pop() ?? '';
      await withDb((db) =>
        db.update(sneakers).set({ departureType: 'sold' }).where(eq(sneakers.id, retiredId)),
      );

      expect(await runReminders(90)).toEqual({ notifications: 1, pairs: 4 });

      const [bundle] = await reminders(cookie);
      expect(bundle?.type).toBe('wear_reminder_bundle');
      expect(bundle?.data.sneakerIds).toEqual(ids);
    });

    test('follows the user settings', async () => {
      const { cookie } = await registerTestUser(app, `settings-${crypto.randomUUID()}@example.com`);
      await createPair(cookie);

      const disable = await app.request('/api/settings', {
        method: 'PATCH',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ wearRemindersEnabled: false }),
      });
      expect(disable.status).toBe(200);
      expect((await runReminders(90)).notifications).toBe(0);

      await app.request('/api/settings', {
        method: 'PATCH',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ wearRemindersEnabled: true, wearReminderDays: 30 }),
      });
      const me = await app.request('/api/auth/me', { headers: { Cookie: cookie } });
      expect(((await me.json()) as { user: Record<string, unknown> }).user).toMatchObject({
        wearRemindersEnabled: true,
        wearReminderDays: 30,
      });

      expect((await runReminders(29)).notifications).toBe(0);
      expect((await runReminders(30)).notifications).toBe(1);
    });

    test('lists the primary image of the reminded pair', async () => {
      const { cookie } = await registerTestUser(app, `image-${crypto.randomUUID()}@example.com`);
      const sneakerId = await createPair(cookie);
      const url = 'https://images.example.com/dunk.png';
      await withDb((db) => db.insert(sneakerImages).values({ sneakerId, sourceUrl: url }));

      await runReminders(90);

      expect((await reminders(cookie))[0]?.images).toEqual([{ sneakerId, url }]);
    });
  });

  describe('monthly summaries', () => {
    const NOW = new Date('2026-12-01T06:00:00Z');

    async function withDb<T>(run: (db: ReturnType<typeof drizzle>) => Promise<T>) {
      const client = postgres(connectionString, { max: 1 });
      try {
        return await run(drizzle(client));
      } finally {
        await client.end({ timeout: 5 });
      }
    }

    async function createPair(cookie: string, model: string, addedOn: string) {
      const response = await app.request('/api/sneakers/custom', {
        method: 'POST',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ brand: 'Nike', model, size: 10, condition: 'deadstock' }),
      });
      const { sneaker } = (await response.json()) as { sneaker: { id: string; userId: string } };
      await withDb((db) =>
        db
          .update(sneakers)
          .set({ createdAt: new Date(`${addedOn}T12:00:00Z`) })
          .where(eq(sneakers.id, sneaker.id)),
      );
      return sneaker;
    }

    async function getSummary(cookie: string, month: string) {
      return app.request(`/api/summaries/${month}`, { headers: { Cookie: cookie } });
    }

    async function runSummaries() {
      const { runMonthlySummaries } = await import('../lib/monthly-summary');
      return runMonthlySummaries(NOW);
    }

    async function seedCollection() {
      const { cookie } = await registerTestUser(app, `summary-${crypto.randomUUID()}@example.com`);
      const sold = await createPair(cookie, 'Sold', '2026-07-10');
      await withDb((db) =>
        db
          .update(sneakers)
          .set({ departureType: 'sold', departedOn: new Date('2026-08-05') })
          .where(eq(sneakers.id, sold.id)),
      );
      const kept = await createPair(cookie, 'Kept', '2026-10-03');
      const deleted = await createPair(cookie, 'Deleted', '2026-10-04');
      await withDb((db) =>
        db.insert(sneakerWears).values([
          { sneakerId: deleted.id, userId: deleted.userId, wornOn: '2026-10-10' },
          { sneakerId: deleted.id, userId: deleted.userId, wornOn: '2026-10-11' },
          { sneakerId: kept.id, userId: kept.userId, wornOn: '2026-10-12' },
        ]),
      );
      return { cookie, userId: kept.userId, kept, deleted };
    }

    test('fills past months, skips empty months and notifies only for last month', async () => {
      const { cookie, userId } = await seedCollection();

      expect(await runSummaries()).toEqual({ users: 1, summaries: 4, notifications: 1 });

      const months = await withDb((db) =>
        db
          .select({ month: monthlySummaries.month })
          .from(monthlySummaries)
          .where(eq(monthlySummaries.userId, userId))
          .orderBy(monthlySummaries.month),
      );
      expect(months.map((row) => row.month)).toEqual([
        '2026-07-01',
        '2026-08-01',
        '2026-10-01',
        '2026-11-01',
      ]);

      const feed = await app.request('/api/notifications', { headers: { Cookie: cookie } });
      const { notifications: items } = (await feed.json()) as {
        notifications: Array<{ type: string; data: Record<string, unknown> }>;
      };
      expect(items.filter((item) => item.type === 'monthly_summary')).toEqual([
        expect.objectContaining({ data: { month: '2026-11' } }),
      ]);

      // A second run changes nothing.
      expect(await runSummaries()).toEqual({ users: 0, summaries: 0, notifications: 0 });
    });

    test('rebuilds summaries saved with an older version without notifying again', async () => {
      const { cookie, userId } = await seedCollection();
      await runSummaries();
      await withDb((db) =>
        db
          .update(monthlySummaries)
          .set({ version: 1, data: { marketValue: { end: null }, bogus: true } })
          .where(eq(monthlySummaries.userId, userId)),
      );
      await withDb((db) => db.delete(notifications).where(eq(notifications.userId, userId)));

      expect(await runSummaries()).toEqual({ users: 1, summaries: 4, notifications: 0 });

      const october = await getSummary(cookie, '2026-10');
      expect(october.status).toBe(200);
      const body = (await october.json()) as { summary: { dailyWears: number[] } };
      expect(body.summary.dailyWears).toHaveLength(31);
      expect(body.summary.dailyWears.slice(9, 12)).toEqual([1, 1, 1]);

      expect(await runSummaries()).toEqual({ users: 0, summaries: 0, notifications: 0 });
    });

    test('saves summaries without a notification when the setting is off', async () => {
      const { cookie, userId } = await seedCollection();
      await app.request('/api/settings', {
        method: 'PATCH',
        headers: { Cookie: cookie, 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlySummaryEnabled: false }),
      });

      expect(await runSummaries()).toEqual({ users: 1, summaries: 4, notifications: 0 });
      const rows = await withDb((db) =>
        db.select().from(notifications).where(eq(notifications.userId, userId)),
      );
      expect(rows.map((row) => row.type)).toEqual(['welcome']);
    });

    test('serves a summary with links to the nearest months', async () => {
      const { cookie, kept, deleted } = await seedCollection();
      await runSummaries();
      await app.request(`/api/sneakers/${deleted.id}`, {
        method: 'DELETE',
        headers: { Cookie: cookie },
      });

      const october = await getSummary(cookie, '2026-10');
      expect(october.status).toBe(200);
      const body = (await october.json()) as {
        previousMonth: string | null;
        nextMonth: string | null;
        summary: {
          wears: number;
          pairsWorn: number;
          added: Array<{ sneakerId: string; available: boolean }>;
          mostWorn: Array<{ sneakerId: string; label: string; count: number; available: boolean }>;
        };
      };
      expect(body.previousMonth).toBe('2026-08');
      expect(body.nextMonth).toBe('2026-11');
      expect(body.summary.wears).toBe(3);
      expect(body.summary.pairsWorn).toBe(2);
      expect(body.summary.mostWorn).toEqual([
        expect.objectContaining({
          sneakerId: deleted.id,
          label: 'Nike Deleted',
          count: 2,
          available: false,
        }),
        expect.objectContaining({ sneakerId: kept.id, count: 1, available: true }),
      ]);

      const november = (await (await getSummary(cookie, '2026-11')).json()) as {
        nextMonth: string | null;
      };
      expect(november.nextMonth).toBeNull();

      expect((await getSummary(cookie, '2026-09')).status).toBe(404);
      expect((await getSummary(cookie, '2026-13')).status).toBe(400);

      const { cookie: otherCookie } = await registerTestUser(
        app,
        `summary-other-${crypto.randomUUID()}@example.com`,
      );
      expect((await getSummary(otherCookie, '2026-10')).status).toBe(404);
    });
  });
});
