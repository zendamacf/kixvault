import { pricingRefreshRuns, sneakers, wishlistItems } from '@kixvault/db';
import type { CatalogSource } from '@kixvault/shared';
import { and, desc, eq, gte, isNotNull } from 'drizzle-orm';
import { db } from '../lib/db';
import { env } from '../lib/env';
import { isKicksdbConfigured } from '../lib/kicksdb';
import { logger } from '../lib/logger';
import { refreshCatalogProductWithPrices, storeProductPrices } from '../lib/pricing';
import {
  dedupeCatalogProducts,
  getWeekStartUtc,
  groupSizesByProduct,
  hasCompletedRefreshThisWeek,
  type PriceableRow,
} from './pricing-refresh-helpers';

export type { PriceableRow } from './pricing-refresh-helpers';
export {
  dedupeCatalogProducts,
  getWeekStartUtc,
  groupSizesByProduct,
  hasCompletedRefreshThisWeek,
} from './pricing-refresh-helpers';

export type PricingRefreshResult =
  | {
      status: 'skipped';
      reason: 'already_completed' | 'kicksdb_not_configured' | 'nothing_to_price';
    }
  | { status: 'completed'; productsRefreshed: number; pricesUpdated: number };

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function loadPriceableSneakers(): Promise<PriceableRow[]> {
  const rows = await db
    .select({
      catalogSource: sneakers.catalogSource,
      catalogId: sneakers.catalogId,
      sku: sneakers.sku,
      size: sneakers.size,
      sizeSystem: sneakers.sizeSystem,
    })
    .from(sneakers)
    .where(
      and(
        isNotNull(sneakers.catalogSource),
        isNotNull(sneakers.catalogId),
        isNotNull(sneakers.sku),
        // Nothing reads prices for a rep, so refreshing them would only spend API calls.
        eq(sneakers.isReplica, false),
      ),
    );

  return rows.map((row) => ({
    catalogSource: row.catalogSource as CatalogSource,
    catalogId: row.catalogId as string,
    sku: row.sku as string,
    size: row.size,
    sizeSystem: row.sizeSystem,
  }));
}

/** Grails linked to a catalog product; `targetSize` is null when the user set no size. */
async function loadPriceableGrails(): Promise<PriceableRow[]> {
  const rows = await db
    .select({
      catalogSource: wishlistItems.catalogSource,
      catalogId: wishlistItems.catalogId,
      sku: wishlistItems.sku,
      size: wishlistItems.targetSize,
      sizeSystem: wishlistItems.targetSizeSystem,
    })
    .from(wishlistItems)
    .where(
      and(
        isNotNull(wishlistItems.catalogSource),
        isNotNull(wishlistItems.catalogId),
        isNotNull(wishlistItems.sku),
      ),
    );

  return rows.map((row) => ({
    catalogSource: row.catalogSource as CatalogSource,
    catalogId: row.catalogId as string,
    sku: row.sku as string,
    size: row.size,
    sizeSystem: row.sizeSystem,
  }));
}

async function hasCompletedRefreshForWeek(now: Date): Promise<boolean> {
  const weekStart = getWeekStartUtc(now);
  const completedRuns = await db
    .select({ startedAt: pricingRefreshRuns.startedAt })
    .from(pricingRefreshRuns)
    .where(
      and(eq(pricingRefreshRuns.status, 'completed'), gte(pricingRefreshRuns.startedAt, weekStart)),
    )
    .orderBy(desc(pricingRefreshRuns.startedAt));

  return hasCompletedRefreshThisWeek(completedRuns, now);
}

/** Refreshes catalog market prices for all priceable collection pairs and grails. */
export async function runPricingRefresh(): Promise<PricingRefreshResult> {
  if (!isKicksdbConfigured()) {
    return { status: 'skipped', reason: 'kicksdb_not_configured' };
  }

  const now = new Date();

  if (await hasCompletedRefreshForWeek(now)) {
    return { status: 'skipped', reason: 'already_completed' };
  }

  const [priceableSneakers, priceableGrails] = await Promise.all([
    loadPriceableSneakers(),
    loadPriceableGrails(),
  ]);
  const priceableRows = [...priceableSneakers, ...priceableGrails];

  if (priceableRows.length === 0) {
    return { status: 'skipped', reason: 'nothing_to_price' };
  }

  const [run] = await db
    .insert(pricingRefreshRuns)
    .values({
      startedAt: now,
      status: 'running',
    })
    .returning({ id: pricingRefreshRuns.id });

  if (!run) {
    throw new Error('Failed to create pricing refresh run');
  }

  const uniqueProducts = dedupeCatalogProducts(priceableRows);
  const sizesByProduct = groupSizesByProduct(priceableRows);

  try {
    let index = 0;
    let pricesUpdated = 0;

    for (const [productKey, product] of uniqueProducts) {
      if (index > 0 && env.pricingRefreshDelayMs > 0) {
        await sleep(env.pricingRefreshDelayMs);
      }

      const { variantPrices } = await refreshCatalogProductWithPrices(
        product.catalogSource,
        product.catalogId,
      );
      pricesUpdated += await storeProductPrices({
        catalogSource: product.catalogSource,
        sku: product.sku,
        variantPrices,
        sizes: sizesByProduct.get(productKey) ?? [],
      });
      index += 1;
    }

    await db
      .update(pricingRefreshRuns)
      .set({
        status: 'completed',
        completedAt: new Date(),
        productsRefreshed: uniqueProducts.size,
      })
      .where(eq(pricingRefreshRuns.id, run.id));

    return {
      status: 'completed',
      productsRefreshed: uniqueProducts.size,
      pricesUpdated,
    };
  } catch (error) {
    await db
      .update(pricingRefreshRuns)
      .set({
        status: 'failed',
        completedAt: new Date(),
      })
      .where(eq(pricingRefreshRuns.id, run.id));

    throw error;
  }
}

if (import.meta.main) {
  runPricingRefresh()
    .then((result) => {
      logger.log(JSON.stringify(result));
      process.exit(0);
    })
    .catch((error) => {
      logger.error(error);
      process.exit(1);
    });
}
