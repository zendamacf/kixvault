import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import journal from '../drizzle/meta/_journal.json';
import * as schema from './schema';
import {
  catalogMarketPrices,
  catalogProductCache,
  priceSnapshots,
  sneakers,
  users,
  wishlistItems,
} from './schema';

const databaseUrl = process.env.TEST_DATABASE_URL ?? null;

const migrationsFolder = join(fileURLToPath(new URL('.', import.meta.url)), '../drizzle');

describe.skipIf(!databaseUrl)('migrations', () => {
  let client: ReturnType<typeof postgres>;
  let db: ReturnType<typeof drizzle<typeof schema>>;

  beforeAll(async () => {
    if (!databaseUrl) {
      return;
    }

    const connectionString = databaseUrl;
    client = postgres(connectionString, { max: 1 });
    db = drizzle(client, { schema });

    await migrate(db, { migrationsFolder });
  });

  afterAll(async () => {
    await client.end({ timeout: 5 });
  });

  test('applies all migrations on an empty database', async () => {
    const [{ count }] = await client<{ count: number }[]>`
      SELECT count(*)::int AS count
      FROM drizzle.__drizzle_migrations
    `;

    expect(count).toBe(journal.entries.length);
  });

  test('creates the expected public tables', async () => {
    const tables = await client<{ table_name: string }[]>`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `;

    expect(tables.map((row) => row.table_name)).toEqual([
      'audit_events',
      'catalog_market_prices',
      'catalog_product_cache',
      'email_verification_tokens',
      'exchange_rates',
      'locations',
      'monthly_summaries',
      'notifications',
      'password_reset_tokens',
      'price_snapshots',
      'pricing_refresh_runs',
      'sessions',
      'sneaker_gallery_360_images',
      'sneaker_images',
      'sneaker_wears',
      'sneakers',
      'users',
      'wishlist_items',
    ]);
  });

  test('creates catalog and full-text search columns on sneakers', async () => {
    const columns = await client<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'sneakers'
      ORDER BY column_name
    `;

    expect(columns.map((row) => row.column_name)).toEqual([
      'brand',
      'catalog_id',
      'catalog_source',
      'colorway',
      'condition',
      'created_at',
      'departed_on',
      'departure_notes',
      'departure_type',
      'description',
      'id',
      'is_replica',
      'last_wear_reminder_at',
      'location_id',
      'manual_market_value',
      'manual_market_value_set_at',
      'model',
      'nickname',
      'notes',
      'primary_image_id',
      'purchase_date',
      'purchase_price',
      'release_date',
      'replica_batch',
      'sale_price',
      'search_vector',
      'size',
      'size_system',
      'sku',
      'updated_at',
      'user_id',
    ]);
  });

  test('adds size systems that default to mens', async () => {
    const columns = await client<
      { table_name: string; column_name: string; column_default: string | null }[]
    >`
      SELECT table_name, column_name, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND column_name IN ('size_system', 'target_size_system')
      ORDER BY table_name
    `;

    expect(columns.map((row) => [row.table_name, row.column_name, row.column_default])).toEqual([
      ['catalog_market_prices', 'size_system', "'mens'::size_system"],
      ['price_snapshots', 'size_system', "'mens'::size_system"],
      ['sneakers', 'size_system', "'mens'::size_system"],
      ['wishlist_items', 'target_size_system', "'mens'::size_system"],
    ]);
  });

  test("backfills women's-only releases to women's sizes and leaves other products alone", async () => {
    const userId = `size-system-backfill-${crypto.randomUUID()}`;
    const source = 'kicksdb:stockx';
    const now = new Date();
    const variant = (size: string, sizeType: string) => ({
      size,
      sizeType,
      price: 200,
      variantId: null,
    });

    await db
      .insert(users)
      .values({ id: userId, email: `${userId}@example.com`, passwordHash: 'h' });
    await db.insert(catalogProductCache).values([
      // Cached after #187 (the "W" stripped) and before it (raw labels).
      {
        catalogSource: source,
        catalogId: 'womens-stripped',
        sku: 'BACKFILL-W1',
        variantPrices: [variant('8', 'us w'), variant('8.5', 'us w')],
        fetchedAt: now,
        expiresAt: now,
      },
      {
        catalogSource: source,
        catalogId: 'womens-raw',
        sku: 'BACKFILL-W2',
        variantPrices: [variant('8W', 'us w')],
        fetchedAt: now,
        expiresAt: now,
      },
      {
        catalogSource: source,
        catalogId: 'unisex',
        sku: 'BACKFILL-U',
        variantPrices: [variant('10', 'us m'), variant('8W', 'us w')],
        fetchedAt: now,
        expiresAt: now,
      },
    ]);

    for (const sku of ['BACKFILL-W1', 'BACKFILL-W2', 'BACKFILL-U']) {
      await db.insert(sneakers).values({
        userId,
        brand: 'Jordan',
        model: 'Air Jordan 1',
        size: '8',
        condition: 'deadstock',
        catalogSource: source,
        sku,
      });
      await db.insert(wishlistItems).values({
        userId,
        brand: 'Jordan',
        model: 'AJ1',
        targetSize: '8',
        catalogSource: source,
        sku,
      });
      await db
        .insert(catalogMarketPrices)
        .values({ catalogSource: source, sku, size: '8', price: '200', pricedAt: now });
      await db
        .insert(priceSnapshots)
        .values({ catalogSource: source, sku, size: '8', snapshotDate: now, price: '200' });
    }

    const backfill = readFileSync(
      join(migrationsFolder, '0028_backfill_womens_only_size_system.sql'),
      'utf8',
    );
    for (const statement of backfill.split('--> statement-breakpoint')) {
      await client.unsafe(statement);
    }

    const systemsBySku = async (table: string, column: string) =>
      Object.fromEntries(
        (
          await client.unsafe<{ sku: string; system: string }[]>(
            `SELECT sku, ${column}::text AS system FROM ${table} WHERE sku LIKE 'BACKFILL-%'`,
          )
        ).map((row) => [row.sku, row.system]),
      );
    const expected = { 'BACKFILL-W1': 'womens', 'BACKFILL-W2': 'womens', 'BACKFILL-U': 'mens' };

    expect(await systemsBySku('sneakers', 'size_system')).toEqual(expected);
    expect(await systemsBySku('wishlist_items', 'target_size_system')).toEqual(expected);
    expect(await systemsBySku('catalog_market_prices', 'size_system')).toEqual(expected);
    expect(await systemsBySku('price_snapshots', 'size_system')).toEqual(expected);

    await db.delete(users).where(eq(users.id, userId));
    await client`DELETE FROM catalog_product_cache WHERE sku LIKE 'BACKFILL-%'`;
    await client`DELETE FROM catalog_market_prices WHERE sku LIKE 'BACKFILL-%'`;
    await client`DELETE FROM price_snapshots WHERE sku LIKE 'BACKFILL-%'`;
  });

  test('adds wear reminder settings with defaults', async () => {
    const columns = await client<{ column_name: string; column_default: string | null }[]>`
      SELECT column_name, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name IN ('wear_reminders_enabled', 'wear_reminder_days')
      ORDER BY column_name
    `;

    expect(columns.map((row) => [row.column_name, row.column_default])).toEqual([
      ['wear_reminder_days', '90'],
      ['wear_reminders_enabled', 'true'],
    ]);
  });

  test('adds monthly summaries with one row per user and month', async () => {
    const [{ indexdef }] = await client<{ indexdef: string }[]>`
      SELECT indexdef
      FROM pg_indexes
      WHERE indexname = 'monthly_summaries_user_id_month_unique'
    `;
    expect(indexdef).toContain('CREATE UNIQUE INDEX');

    const [{ column_default }] = await client<{ column_default: string | null }[]>`
      SELECT column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'monthly_summary_enabled'
    `;
    expect(column_default).toBe('true');
  });

  test('adds replica columns that default to off', async () => {
    const columns = await client<
      { table_name: string; column_name: string; column_default: string | null }[]
    >`
      SELECT table_name, column_name, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND column_name IN ('is_replica', 'replica_batch', 'replicas_enabled')
      ORDER BY table_name, column_name
    `;

    expect(columns.map((row) => [row.table_name, row.column_name, row.column_default])).toEqual([
      ['sneakers', 'is_replica', 'false'],
      ['sneakers', 'replica_batch', null],
      ['users', 'replicas_enabled', 'false'],
    ]);
  });

  test('keeps the search index and finds pairs by replica batch', async () => {
    const indexes = await client<{ indexname: string }[]>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'sneakers'
        AND indexname = 'sneakers_search_vector_idx'
    `;
    expect(indexes).toHaveLength(1);

    const userId = 'replica-search-user';
    await db.insert(users).values({
      id: userId,
      email: 'replica-search@example.com',
      passwordHash: 'hash',
    });
    const [row] = await db
      .insert(sneakers)
      .values({
        userId,
        brand: 'Nike',
        model: 'Air Jordan 4',
        size: '10',
        condition: 'deadstock',
        isReplica: true,
        replicaBatch: 'LJR',
      })
      .returning();

    const matches = await db
      .select({ id: sneakers.id })
      .from(sneakers)
      .where(sql`${sneakers.searchVector} @@ plainto_tsquery('simple', 'ljr')`);
    expect(matches.some((match) => match.id === row.id)).toBe(true);

    await db.delete(users).where(eq(users.id, userId));
  });

  test('adds the departure type enum and its index', async () => {
    const [{ labels }] = await client<{ labels: string[] }[]>`
      SELECT array_agg(enumlabel ORDER BY enumsortorder) AS labels
      FROM pg_enum
      JOIN pg_type ON pg_type.oid = pg_enum.enumtypid
      WHERE pg_type.typname = 'departure_type'
    `;

    expect(labels).toEqual(['sold', 'donated', 'gifted', 'traded', 'lost', 'other']);

    const indexes = await client<{ indexname: string }[]>`
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = 'sneakers'
        AND indexname = 'sneakers_user_id_departure_type_idx'
    `;

    expect(indexes).toHaveLength(1);
  });

  test('leaves existing pairs active with no departure data', async () => {
    const userId = 'departure-default-user';

    await db.insert(users).values({
      id: userId,
      email: 'departure-default@example.com',
      passwordHash: 'hash',
    });
    const [row] = await db
      .insert(sneakers)
      .values({ userId, brand: 'Nike', model: 'Dunk', size: '10', condition: 'worn' })
      .returning();

    expect(row.departureType).toBeNull();
    expect(row.departedOn).toBeNull();
    expect(row.salePrice).toBeNull();
    expect(row.departureNotes).toBeNull();

    await db.delete(users).where(eq(users.id, userId));
  });

  test('creates sneaker_images table columns', async () => {
    const columns = await client<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'sneaker_images'
      ORDER BY column_name
    `;

    expect(columns.map((row) => row.column_name)).toEqual([
      'created_at',
      'fetch_error',
      'fetch_status',
      'fetched_at',
      'id',
      'sneaker_id',
      'source_url',
      'storage_path',
    ]);
  });

  test('creates sneaker_gallery_360_images table columns', async () => {
    const columns = await client<{ column_name: string }[]>`
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'sneaker_gallery_360_images'
      ORDER BY column_name
    `;

    expect(columns.map((row) => row.column_name)).toEqual([
      'created_at',
      'fetch_error',
      'fetch_status',
      'fetched_at',
      'id',
      'sneaker_id',
      'sort_order',
      'source_url',
      'storage_path',
    ]);
  });

  test('supports basic inserts after migration', async () => {
    const userId = `migration-test-${crypto.randomUUID()}`;

    await db.insert(users).values({
      id: userId,
      email: `${userId}@example.com`,
      passwordHash: 'test-hash',
    });

    const [sneaker] = await db
      .insert(sneakers)
      .values({
        userId,
        brand: 'Nike',
        model: 'Air Max 1',
        size: '10',
        condition: 'deadstock',
        sku: 'TEST-SKU-001',
        notes: 'migration smoke test',
      })
      .returning({
        id: sneakers.id,
        searchVector: sneakers.searchVector,
      });

    expect(sneaker?.id).toBeTruthy();
    expect(sneaker?.searchVector).toBeTruthy();

    const searchMatches = await db
      .select({ id: sneakers.id })
      .from(sneakers)
      .where(sql`${sneakers.searchVector} @@ plainto_tsquery('english', 'Nike')`);

    expect(searchMatches.some((row) => row.id === sneaker?.id)).toBe(true);

    await db.delete(sneakers).where(sql`${sneakers.userId} = ${userId}`);
    await db.delete(users).where(sql`${users.id} = ${userId}`);
  });
});
