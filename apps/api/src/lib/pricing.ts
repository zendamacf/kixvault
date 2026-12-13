import { getStockxProduct, type StockXProduct } from '@kicksdb/sdk';
import {
  type CatalogVariantPrice,
  catalogMarketPrices,
  catalogProductCache,
  priceSnapshots,
} from '@kixvault/db';
import {
  type CatalogSearchResult,
  type CatalogSource,
  inPrimarySizeSystem,
  type MarketPriceSource,
  matchVariantPrice,
  normalizeSizeValue,
  type PriceRange,
  type PriceRangeEntry,
  type SizeSystem,
  type VariantPrice,
} from '@kixvault/shared';
import { and, desc, eq, or } from 'drizzle-orm';
import {
  CatalogProductNotFoundError,
  CatalogSearchError,
  fetchCatalogProduct,
  normalizeStockxProduct,
} from './catalog';
import { isCatalogPriced } from './catalog-priced';
import { db } from './db';
import { ensureKicksdbClient, isKicksdbConfigured } from './kicksdb';
import { logger } from './logger';
import {
  isTrackableVariant,
  type ListedVariantPrice,
  normalizeVariantSizes,
  summarizeRangeHistory,
} from './price-range-history';

export const PRODUCT_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MARKET = 'US';

type PricedVariant = {
  size?: string;
  size_type?: string;
  id?: string;
  lowest_ask?: number;
  prices?: Array<{
    price?: number;
    type?: string;
  }>;
};

export type CatalogProductWithPrices = {
  product: CatalogSearchResult;
  variantPrices: VariantPrice[];
};

export type MarketPriceRecord = {
  price: number;
  pricedAt: Date;
  currency: string;
  source: MarketPriceSource;
};

/** StockX often reports $0 when there is no ask; treat those as missing. */
export function normalizeMarketPrice(price: number | null | undefined): number | null {
  if (typeof price !== 'number' || !Number.isFinite(price) || price <= 0) {
    return null;
  }

  return price;
}

function getStandardVariantPrice(variant: PricedVariant): number | null {
  const standardPrice = variant.prices?.find((entry) => entry.type === 'standard')?.price;
  const fromStandard = normalizeMarketPrice(standardPrice);

  if (fromStandard !== null) {
    return fromStandard;
  }

  return normalizeMarketPrice(variant.lowest_ask);
}

export function extractVariantPrices(product: StockXProduct): VariantPrice[] {
  const variants = product.variants ?? [];
  const prices: ListedVariantPrice[] = [];

  for (const variant of variants as PricedVariant[]) {
    if (!variant.size) {
      continue;
    }

    const price = getStandardVariantPrice(variant);

    if (price === null) {
      continue;
    }

    prices.push({
      size: variant.size,
      sizeType: variant.size_type ?? null,
      price,
      variantId: variant.id ?? null,
    });
  }

  return normalizeVariantSizes(prices);
}

function toDbVariantPrices(variantPrices: VariantPrice[]): CatalogVariantPrice[] {
  return variantPrices.map((variant) => ({
    size: variant.size,
    sizeType: variant.sizeType,
    sizeSystem: variant.sizeSystem,
    price: variant.price,
    variantId: variant.variantId,
  }));
}

/** Also normalizes sizes, for rows cached before `extractVariantPrices` stored size systems. */
function fromDbVariantPrices(variantPrices: CatalogVariantPrice[]): VariantPrice[] {
  return normalizeVariantSizes(
    variantPrices.map((variant) => ({
      size: variant.size,
      sizeType: variant.sizeType,
      sizeSystem: variant.sizeSystem,
      price: variant.price,
      variantId: variant.variantId,
    })),
  );
}

async function fetchProductWithPricesFromApi(
  catalogSource: CatalogSource,
  catalogId: string,
): Promise<CatalogProductWithPrices> {
  ensureKicksdbClient();

  if (catalogSource === 'kicksdb:stockx') {
    const { data, error, response } = await getStockxProduct({
      path: { id: catalogId },
      query: {
        market: MARKET,
        'display[traits]': true,
        'display[variants]': true,
        'display[prices]': true,
      },
    });

    if (error) {
      if (response.status === 404) {
        throw new CatalogProductNotFoundError();
      }

      throw new CatalogSearchError('KicksDB request failed', response.status);
    }

    if (!data?.data) {
      throw new CatalogProductNotFoundError();
    }

    return {
      product: normalizeStockxProduct(data.data),
      variantPrices: extractVariantPrices(data.data),
    };
  }

  throw new CatalogSearchError('Unsupported catalog source', 400);
}

async function readDbProductCache(
  catalogSource: CatalogSource,
  catalogId: string,
): Promise<VariantPrice[] | null> {
  const [cached] = await db
    .select()
    .from(catalogProductCache)
    .where(
      and(
        eq(catalogProductCache.catalogSource, catalogSource),
        eq(catalogProductCache.catalogId, catalogId),
      ),
    );

  if (!cached || cached.expiresAt <= new Date()) {
    return null;
  }

  return fromDbVariantPrices(cached.variantPrices);
}

export async function getCatalogProductWithPrices(
  catalogSource: CatalogSource,
  catalogId: string,
): Promise<CatalogProductWithPrices> {
  const cachedVariantPrices = await readDbProductCache(catalogSource, catalogId);

  if (cachedVariantPrices) {
    const product = await fetchCatalogProduct(catalogSource, catalogId);
    return { product, variantPrices: cachedVariantPrices };
  }

  const fetched = await fetchProductWithPricesFromApi(catalogSource, catalogId);
  await upsertCatalogProductCache(fetched.product, fetched.variantPrices);

  return fetched;
}

export async function fetchAndCacheCatalogProductWithPrices(
  catalogSource: CatalogSource,
  catalogId: string,
): Promise<CatalogProductWithPrices> {
  return getCatalogProductWithPrices(catalogSource, catalogId);
}

export async function refreshCatalogProductWithPrices(
  catalogSource: CatalogSource,
  catalogId: string,
): Promise<CatalogProductWithPrices> {
  const fetched = await fetchProductWithPricesFromApi(catalogSource, catalogId);
  await upsertCatalogProductCache(fetched.product, fetched.variantPrices);
  return fetched;
}

export async function upsertCatalogProductCache(
  product: CatalogSearchResult,
  variantPrices: VariantPrice[],
): Promise<void> {
  const now = new Date();

  await db
    .insert(catalogProductCache)
    .values({
      catalogSource: product.catalogSource,
      catalogId: product.catalogId,
      sku: product.sku,
      variantPrices: toDbVariantPrices(variantPrices),
      fetchedAt: now,
      expiresAt: new Date(now.getTime() + PRODUCT_CACHE_TTL_MS),
    })
    .onConflictDoUpdate({
      target: [catalogProductCache.catalogSource, catalogProductCache.catalogId],
      set: {
        sku: product.sku,
        variantPrices: toDbVariantPrices(variantPrices),
        fetchedAt: now,
        expiresAt: new Date(now.getTime() + PRODUCT_CACHE_TTL_MS),
      },
    });
}

function getSnapshotDate(): Date {
  return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
}

/** A size a pair or grail is tracking, in its size system. */
export type TrackedSize = {
  size: number;
  sizeSystem: SizeSystem;
};

/** Upserts the current market price for one size. Returns false when the price is unusable. */
async function storeMarketPrice(input: {
  catalogSource: CatalogSource;
  sku: string;
  size: number;
  sizeSystem: SizeSystem;
  price: number;
  variantId?: string | null;
  currency?: string;
}): Promise<boolean> {
  const price = normalizeMarketPrice(input.price);

  if (price === null) {
    return false;
  }

  const now = new Date();
  const sizeValue = input.size.toString();
  const currency = input.currency ?? 'USD';

  await db
    .insert(catalogMarketPrices)
    .values({
      catalogSource: input.catalogSource,
      sku: input.sku,
      size: sizeValue,
      sizeSystem: input.sizeSystem,
      price: price.toString(),
      currency,
      pricedAt: now,
      variantId: input.variantId ?? null,
    })
    .onConflictDoUpdate({
      target: [
        catalogMarketPrices.catalogSource,
        catalogMarketPrices.sku,
        catalogMarketPrices.size,
        catalogMarketPrices.sizeSystem,
      ],
      set: {
        price: price.toString(),
        currency,
        pricedAt: now,
        variantId: input.variantId ?? null,
      },
    });

  return true;
}

/** Today's snapshot for every trackable size of a product, so its range has a history. */
async function storeVariantSnapshots(input: {
  catalogSource: CatalogSource;
  sku: string;
  variantPrices: VariantPrice[];
}): Promise<void> {
  const snapshotDate = getSnapshotDate();
  const bySize = new Map<string, { size: string; sizeSystem: SizeSystem; price: number }>();

  for (const variant of input.variantPrices) {
    const price = normalizeMarketPrice(variant.price);

    if (price === null || !isTrackableVariant(variant)) {
      continue;
    }

    const size = normalizeSizeValue(variant.size);
    const key = `${variant.sizeSystem}:${size}`;

    // Keep the first listing of a size, the one `matchVariantPrice` uses for market prices.
    if (!bySize.has(key)) {
      bySize.set(key, { size, sizeSystem: variant.sizeSystem, price });
    }
  }

  if (bySize.size === 0) {
    return;
  }

  await db
    .insert(priceSnapshots)
    .values(
      [...bySize.values()].map(({ size, sizeSystem, price }) => ({
        catalogSource: input.catalogSource,
        sku: input.sku,
        size,
        sizeSystem,
        snapshotDate,
        price: price.toString(),
        currency: 'USD',
      })),
    )
    .onConflictDoNothing();
}

/**
 * Stores what a fetch of a product's prices tells us: a snapshot for every trackable size in
 * every size system, and the current market price for each of `sizes` (the sizes pairs or
 * grails are tracking). The snapshots cover those sizes too: a size only gets a price from a
 * trackable listing in the same size system. Returns how many of `sizes` got a market price.
 */
export async function storeProductPrices(input: {
  catalogSource: CatalogSource;
  sku: string;
  variantPrices: VariantPrice[];
  sizes: TrackedSize[];
}): Promise<number> {
  await storeVariantSnapshots(input);

  let stored = 0;

  for (const { size, sizeSystem } of input.sizes) {
    const matchedPrice = matchVariantPrice(size, sizeSystem, input.variantPrices);

    if (
      matchedPrice &&
      (await storeMarketPrice({
        catalogSource: input.catalogSource,
        sku: input.sku,
        size,
        sizeSystem,
        price: matchedPrice.price,
        variantId: matchedPrice.variantId,
      }))
    ) {
      stored += 1;
    }
  }

  return stored;
}

/**
 * Loads prices for a catalog pair or grail right away instead of waiting for the weekly
 * refresh: fills the product cache, stores today's snapshot for every size and the market
 * price for each of `sizes`. Pass `variantPrices` when the caller already has them. Failures
 * are logged and never fail the request.
 */
export async function seedCatalogPrices(
  item: { catalogSource: string | null; catalogId: string | null; sku: string | null },
  sizes: TrackedSize[],
  variantPrices?: VariantPrice[],
): Promise<void> {
  if (!item.catalogSource || !item.catalogId || !item.sku || !isKicksdbConfigured()) {
    return;
  }

  const catalogSource = item.catalogSource as CatalogSource;

  try {
    await storeProductPrices({
      catalogSource,
      sku: item.sku,
      variantPrices:
        variantPrices ??
        (await getCatalogProductWithPrices(catalogSource, item.catalogId)).variantPrices,
      sizes,
    });
  } catch (error) {
    logger.warn('Failed to seed catalog prices', error);
  }
}

/**
 * What identifies a market price: a catalog product (source + SKU) in one size and size
 * system. Sneaker rows match this shape directly, and may carry the owner's manual value as a
 * fallback; grails map `targetSize` and `targetSizeSystem` to `size` and `sizeSystem` and may
 * have no size.
 */
export type PricedItem = {
  catalogSource: string | null;
  sku: string | null;
  size: string | null;
  sizeSystem: SizeSystem;
  manualMarketValue?: string | null;
  manualMarketValueSetAt?: Date | null;
  /** A rep is never priced, so its value cannot be mistaken for the real pair's. */
  isReplica?: boolean;
};

/** The stored manual market value (a `numeric` string) as a number, or null when unset. */
export function parseManualMarketValue(row: Pick<PricedItem, 'manualMarketValue'>): number | null {
  return row.manualMarketValue != null ? Number(row.manualMarketValue) : null;
}

function getMarketPriceKey(row: PricedItem): string | null {
  if (!isCatalogPriced(row) || row.size === null) {
    return null;
  }

  return marketPriceKey(row.catalogSource, row.sku, row.size, row.sizeSystem);
}

function marketPriceKey(
  catalogSource: string,
  sku: string,
  size: string,
  sizeSystem: SizeSystem,
): string {
  return `${catalogSource}:${sku}:${sizeSystem}:${normalizeSizeValue(size)}`;
}

export async function getMarketPricesForSneakers(
  rows: PricedItem[],
): Promise<Map<string, MarketPriceRecord>> {
  const keys = new Set<string>();
  const conditions = rows
    .map((row) => {
      if (!isCatalogPriced(row) || row.size === null) {
        return null;
      }

      const key = getMarketPriceKey(row);

      if (!key || keys.has(key)) {
        return null;
      }

      keys.add(key);

      return and(
        eq(catalogMarketPrices.catalogSource, row.catalogSource),
        eq(catalogMarketPrices.sku, row.sku),
        eq(catalogMarketPrices.size, row.size),
        eq(catalogMarketPrices.sizeSystem, row.sizeSystem),
      );
    })
    .filter((condition): condition is NonNullable<typeof condition> => condition !== null);

  if (conditions.length === 0) {
    return new Map();
  }

  const priceRows = await db
    .select()
    .from(catalogMarketPrices)
    .where(or(...conditions));

  const prices = new Map<string, MarketPriceRecord>();

  for (const row of priceRows) {
    const price = normalizeMarketPrice(Number(row.price));

    if (price === null) {
      continue;
    }

    prices.set(marketPriceKey(row.catalogSource, row.sku, row.size, row.sizeSystem), {
      price,
      pricedAt: row.pricedAt,
      currency: row.currency,
      source: 'catalog',
    });
  }

  return prices;
}

/** The catalog market price for an item, else the owner's manual value, else null. */
export function getMarketPriceForSneaker(
  row: PricedItem,
  prices: Map<string, MarketPriceRecord>,
): MarketPriceRecord | null {
  // Also covers the manual value, which the API clears when a pair becomes a rep.
  if (row.isReplica) {
    return null;
  }

  const key = getMarketPriceKey(row);
  const catalogPrice = key ? prices.get(key) : undefined;

  if (catalogPrice) {
    return catalogPrice;
  }

  const manualPrice = normalizeMarketPrice(parseManualMarketValue(row));

  if (manualPrice === null || !row.manualMarketValueSetAt) {
    return null;
  }

  return {
    price: manualPrice,
    pricedAt: row.manualMarketValueSetAt,
    currency: 'USD',
    source: 'manual',
  };
}

export function computeGainLoss(
  purchasePrice: string | null,
  marketPrice: number | null,
): number | null {
  const normalizedMarketPrice = normalizeMarketPrice(marketPrice);

  if (normalizedMarketPrice === null || !purchasePrice) {
    return null;
  }

  return normalizedMarketPrice - Number(purchasePrice);
}

export type PriceSnapshotEntry = {
  snapshotDate: string;
  price: number;
  currency: string;
};

export async function getPriceSnapshotsForSneaker(row: PricedItem): Promise<PriceSnapshotEntry[]> {
  if (!isCatalogPriced(row) || row.size === null) {
    return [];
  }

  const snapshots = await db
    .select({
      snapshotDate: priceSnapshots.snapshotDate,
      price: priceSnapshots.price,
      currency: priceSnapshots.currency,
    })
    .from(priceSnapshots)
    .where(
      and(
        eq(priceSnapshots.catalogSource, row.catalogSource),
        eq(priceSnapshots.sku, row.sku),
        eq(priceSnapshots.size, row.size),
        eq(priceSnapshots.sizeSystem, row.sizeSystem),
      ),
    )
    .orderBy(desc(priceSnapshots.snapshotDate));

  return snapshots.flatMap((snapshot) => {
    const price = normalizeMarketPrice(Number(snapshot.price));

    if (price === null) {
      return [];
    }

    return [
      {
        snapshotDate: snapshot.snapshotDate.toISOString().slice(0, 10),
        price,
        currency: snapshot.currency,
      },
    ];
  });
}

/**
 * Lowest and highest usable price across the trackable sizes of the product's main size system
 * (the ones its history covers): men's for a unisex release, women's for a women's-only one.
 * Null when no such size has a price.
 */
export function computePriceRange(variantPrices: VariantPrice[]): PriceRange | null {
  let low: number | null = null;
  let high: number | null = null;

  for (const variant of inPrimarySizeSystem(variantPrices)) {
    const price = normalizeMarketPrice(variant.price);

    if (price === null || !isTrackableVariant(variant)) {
      continue;
    }

    low = low === null ? price : Math.min(low, price);
    high = high === null ? price : Math.max(high, price);
  }

  return low === null || high === null ? null : { low, high };
}

function getProductKey(catalogSource: string, catalogId: string): string {
  return `${catalogSource}:${catalogId}`;
}

/**
 * Price ranges for catalog products, read from the stored variant prices. Unlike
 * `readDbProductCache`, this ignores the cache expiry: the weekly refresh is the source of
 * truth, and the range must stay visible between refreshes.
 */
export async function getPriceRangesForProducts(
  products: Array<{ catalogSource: string | null; catalogId: string | null }>,
): Promise<Map<string, PriceRange>> {
  const keys = new Set<string>();
  const conditions = products.flatMap((product) => {
    if (!product.catalogSource || !product.catalogId) {
      return [];
    }

    const key = getProductKey(product.catalogSource, product.catalogId);

    if (keys.has(key)) {
      return [];
    }

    keys.add(key);

    return [
      and(
        eq(catalogProductCache.catalogSource, product.catalogSource),
        eq(catalogProductCache.catalogId, product.catalogId),
      ),
    ];
  });

  if (conditions.length === 0) {
    return new Map();
  }

  const rows = await db
    .select({
      catalogSource: catalogProductCache.catalogSource,
      catalogId: catalogProductCache.catalogId,
      variantPrices: catalogProductCache.variantPrices,
    })
    .from(catalogProductCache)
    .where(or(...conditions));

  const ranges = new Map<string, PriceRange>();

  for (const row of rows) {
    const range = computePriceRange(fromDbVariantPrices(row.variantPrices));

    if (range) {
      ranges.set(getProductKey(row.catalogSource, row.catalogId), range);
    }
  }

  return ranges;
}

export function getPriceRangeForProduct(
  product: { catalogSource: string | null; catalogId: string | null },
  ranges: Map<string, PriceRange>,
): PriceRange | null {
  if (!product.catalogSource || !product.catalogId) {
    return null;
  }

  return ranges.get(getProductKey(product.catalogSource, product.catalogId)) ?? null;
}

/**
 * Daily low and high across the sizes of a product's main size system (as in
 * `computePriceRange`), newest first. Empty without a catalog link.
 */
export async function getPriceRangeHistory(product: {
  catalogSource: string | null;
  sku: string | null;
}): Promise<PriceRangeEntry[]> {
  if (!product.catalogSource || !product.sku) {
    return [];
  }

  const snapshots = await db
    .select({
      snapshotDate: priceSnapshots.snapshotDate,
      price: priceSnapshots.price,
      sizeSystem: priceSnapshots.sizeSystem,
    })
    .from(priceSnapshots)
    .where(
      and(
        eq(priceSnapshots.catalogSource, product.catalogSource),
        eq(priceSnapshots.sku, product.sku),
      ),
    );

  return summarizeRangeHistory(
    inPrimarySizeSystem(snapshots).flatMap((snapshot) => {
      const price = normalizeMarketPrice(Number(snapshot.price));
      return price === null
        ? []
        : [{ snapshotDate: snapshot.snapshotDate.toISOString().slice(0, 10), price }];
    }),
  );
}
