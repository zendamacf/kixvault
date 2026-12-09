import { sneakers, wishlistItems } from '@kixvault/db';
import type {
  CatalogSource,
  MoveWishlistToCollectionInput,
  PriceRangeEntry,
  PriceSnapshotEntry,
  VariantPrice,
} from '@kixvault/shared';
import { and, desc, eq } from 'drizzle-orm';
import { CatalogProductNotFoundError, CatalogSearchError } from './catalog';
import { db } from './db';
import { enqueueImageFetches } from './image-fetch-queue';
import { isKicksdbConfigured } from './kicksdb';
import { logger } from './logger';
import {
  getCatalogProductWithPrices,
  getMarketPriceForSneaker,
  getMarketPricesForSneakers,
  getPriceRangeForProduct,
  getPriceRangeHistory,
  getPriceRangesForProducts,
  getPriceSnapshotsForSneaker,
  type PricedItem,
  storeProductPrices,
} from './pricing';
import { replaceSneakerGallery360Images } from './sneaker-gallery-360-images';
import { replaceSneakerPrimaryImage } from './sneaker-images';
import { formatSneakerWithPricing, parsePurchaseDate } from './sneakers';

type WishlistRow = typeof wishlistItems.$inferSelect;

import { formatWishlistItem, parseTargetSize } from './wishlist-format';

export { formatWishlistItem, parseWishlistId } from './wishlist-format';
export { buildWishlistUpdate } from './wishlist-update';

/** A grail as a priced item: its target size stands in for the size of an owned pair. */
function toPricedItem(row: WishlistRow): PricedItem {
  return { catalogSource: row.catalogSource, sku: row.sku, size: row.targetSize };
}

/**
 * Formats grails with market data: the price for the target size when one is set, otherwise
 * the range across all sizes. Prices are loaded in two queries for the whole list.
 */
export async function formatWishlistItemsWithPricing(rows: WishlistRow[]) {
  const [marketPrices, priceRanges] = await Promise.all([
    getMarketPricesForSneakers(rows.map(toPricedItem)),
    getPriceRangesForProducts(rows.filter((row) => row.targetSize === null)),
  ]);

  return rows.map((row) => {
    // Null for grails with no size, which get the range instead.
    const marketPrice = getMarketPriceForSneaker(toPricedItem(row), marketPrices);

    return formatWishlistItem(row, {
      currentMarketPrice: marketPrice?.price ?? null,
      pricedAt: marketPrice?.pricedAt.toISOString() ?? null,
      priceRange: row.targetSize === null ? getPriceRangeForProduct(row, priceRanges) : null,
    });
  });
}

export async function formatWishlistItemWithPricing(row: WishlistRow) {
  const [item] = await formatWishlistItemsWithPricing([row]);
  return item;
}

/**
 * Price history for a grail: snapshots for its size when it has one, otherwise the daily low
 * and high across sizes. Both are empty without a catalog link.
 */
export async function getGrailPriceHistory(
  row: WishlistRow,
): Promise<{ history: PriceSnapshotEntry[]; rangeHistory: PriceRangeEntry[] }> {
  if (row.targetSize !== null) {
    return { history: await getPriceSnapshotsForSneaker(toPricedItem(row)), rangeHistory: [] };
  }

  return { history: [], rangeHistory: await getPriceRangeHistory(row) };
}

/**
 * Loads prices for a catalog grail right away instead of waiting for the weekly refresh: this
 * fills the product cache (the current range), stores today's snapshot for every size (the
 * range history) and, when the grail has a size, its market price. Pass `variantPrices` when
 * the caller already has them. Failures are logged and never fail the request.
 */
export async function seedGrailPrices(
  row: WishlistRow,
  variantPrices?: VariantPrice[],
): Promise<void> {
  if (!row.catalogSource || !row.catalogId || !row.sku || !isKicksdbConfigured()) {
    return;
  }

  const catalogSource = row.catalogSource as CatalogSource;

  try {
    const prices =
      variantPrices ??
      (await getCatalogProductWithPrices(catalogSource, row.catalogId)).variantPrices;
    const size = parseTargetSize(row.targetSize);

    await storeProductPrices({
      catalogSource,
      sku: row.sku,
      variantPrices: prices,
      sizes: size === null ? [] : [size],
    });
  } catch (error) {
    logger.warn('Failed to seed grail prices', error);
  }
}

export async function moveWishlistItemToCollection(
  userId: string,
  item: WishlistRow,
  input: MoveWishlistToCollectionInput,
) {
  const notes = input.notes ?? item.notes ?? null;

  if (item.catalogSource && item.catalogId && isKicksdbConfigured()) {
    const { product: catalogProduct, variantPrices } = await getCatalogProductWithPrices(
      item.catalogSource as 'kicksdb:stockx',
      item.catalogId,
    );

    const [row] = await db
      .insert(sneakers)
      .values({
        userId,
        brand: catalogProduct.brand,
        model: catalogProduct.model,
        colorway: catalogProduct.colorway,
        nickname: catalogProduct.nickname,
        size: input.size.toString(),
        sizeSystem: input.sizeSystem ?? item.targetSizeSystem,
        condition: input.condition,
        purchasePrice: input.purchasePrice?.toString() ?? null,
        purchaseDate: parsePurchaseDate(input.purchaseDate),
        notes,
        sku: catalogProduct.sku,
        catalogSource: catalogProduct.catalogSource,
        catalogId: catalogProduct.catalogId,
        releaseDate: parsePurchaseDate(catalogProduct.releaseDate),
        description: catalogProduct.description,
      })
      .returning();

    const imageFetchIds: Array<{ id: string; kind: 'primary' | 'gallery360' }> = [];

    if (catalogProduct.imageUrl) {
      const primaryImage = await replaceSneakerPrimaryImage(row.id, catalogProduct.imageUrl);

      if (primaryImage) {
        imageFetchIds.push({ id: primaryImage.id, kind: 'primary' });
      }
    }

    if (catalogProduct.gallery360Urls.length > 0) {
      const gallery360Images = await replaceSneakerGallery360Images(
        row.id,
        catalogProduct.gallery360Urls,
      );
      imageFetchIds.push(
        ...gallery360Images.map((image) => ({ id: image.id, kind: 'gallery360' as const })),
      );
    }

    for (const imageFetch of imageFetchIds) {
      enqueueImageFetches([imageFetch.id], { kind: imageFetch.kind });
    }

    await storeProductPrices({
      catalogSource: catalogProduct.catalogSource,
      sku: catalogProduct.sku,
      variantPrices,
      sizes: [input.size],
    });

    await db.delete(wishlistItems).where(eq(wishlistItems.id, item.id));

    return formatSneakerWithPricing(row);
  }

  const [row] = await db
    .insert(sneakers)
    .values({
      userId,
      brand: item.brand,
      model: item.model,
      colorway: item.colorway,
      nickname: item.nickname,
      size: input.size.toString(),
      sizeSystem: input.sizeSystem ?? item.targetSizeSystem,
      condition: input.condition,
      purchasePrice: input.purchasePrice?.toString() ?? null,
      purchaseDate: parsePurchaseDate(input.purchaseDate),
      notes,
      sku: item.sku,
      catalogSource: item.catalogSource,
      catalogId: item.catalogId,
      releaseDate: item.releaseDate,
      description: item.description,
    })
    .returning();

  if (item.imageUrl) {
    const primaryImage = await replaceSneakerPrimaryImage(row.id, item.imageUrl);

    if (primaryImage) {
      enqueueImageFetches([primaryImage.id]);
    }
  }

  await db.delete(wishlistItems).where(eq(wishlistItems.id, item.id));

  return formatSneakerWithPricing(row);
}

export async function listWishlistItemsForUser(userId: string) {
  const rows = await db
    .select()
    .from(wishlistItems)
    .where(eq(wishlistItems.userId, userId))
    .orderBy(desc(wishlistItems.createdAt));

  return formatWishlistItemsWithPricing(rows);
}

export async function getWishlistItemForUser(userId: string, id: string) {
  const [row] = await db
    .select()
    .from(wishlistItems)
    .where(and(eq(wishlistItems.id, id), eq(wishlistItems.userId, userId)));

  return row ?? null;
}

export { CatalogProductNotFoundError, CatalogSearchError };
