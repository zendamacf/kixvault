import { sneakers, sneakerWears, wishlistItems } from '@kixvault/db';
import { and, eq, isNull } from 'drizzle-orm';
import { Hono } from 'hono';
import { buildAnalytics } from '../lib/analytics';
import { computeCollectionMarketStats } from '../lib/collection-stats';
import { db } from '../lib/db';
import { getLocationsForSneakers } from '../lib/locations';
import { loadSnapshotsForItems } from '../lib/price-snapshots';
import { getMarketPricesForSneakers } from '../lib/pricing';
import { requireAuth, sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

export const statsRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .use(requireAuth)
  .get('/', async (c) => {
    const user = c.get('user');

    const rows = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.userId, user?.id ?? ''), isNull(sneakers.departureType)));

    const count = rows.length;
    const totalSpend = rows.reduce(
      (sum, row) => sum + (row.purchasePrice ? Number(row.purchasePrice) : 0),
      0,
    );
    const marketPrices = await getMarketPricesForSneakers(rows);
    const marketStats = computeCollectionMarketStats(rows, marketPrices);
    // Null with rep tracking off, so the web shows no rep note to owners who don't track reps.
    const replicaCount = user?.replicasEnabled ? rows.filter((row) => row.isReplica).length : null;

    return c.json({
      stats: {
        count,
        totalSpend,
        avgSpend: count > 0 ? totalSpend / count : 0,
        ...marketStats,
        replicaCount,
      },
    });
  })
  .get('/analytics', async (c) => {
    const user = c.get('user');
    const userId = user?.id ?? '';

    const [rows, grailRows] = await Promise.all([
      db.select().from(sneakers).where(eq(sneakers.userId, userId)),
      db
        .select({
          sku: wishlistItems.sku,
          catalogSource: wishlistItems.catalogSource,
          targetSize: wishlistItems.targetSize,
          targetSizeSystem: wishlistItems.targetSizeSystem,
        })
        .from(wishlistItems)
        .where(eq(wishlistItems.userId, userId)),
    ]);

    const snapshots = await loadSnapshotsForItems([
      ...rows,
      ...grailRows.map((grail) => ({
        ...grail,
        size: grail.targetSize,
        sizeSystem: grail.targetSizeSystem,
      })),
    ]);

    const wearRows = await db
      .select({ sneakerId: sneakerWears.sneakerId, wornOn: sneakerWears.wornOn })
      .from(sneakerWears)
      .where(eq(sneakerWears.userId, userId));

    const locationsById = await getLocationsForSneakers(rows);

    const analytics = buildAnalytics({
      sneakers: rows.map((row) => ({
        id: row.id,
        brand: row.brand,
        model: row.model,
        nickname: row.nickname,
        condition: row.condition,
        size: row.size,
        sizeSystem: row.sizeSystem,
        sku: row.sku,
        catalogSource: row.catalogSource,
        purchaseDate: row.purchaseDate ? row.purchaseDate.toISOString().slice(0, 10) : null,
        purchasePrice: row.purchasePrice,
        departureType: row.departureType,
        departedOn: row.departedOn ? row.departedOn.toISOString().slice(0, 10) : null,
        salePrice: row.salePrice,
        isReplica: row.isReplica,
        location: row.locationId ? locationsById.get(row.locationId) : null,
      })),
      grails: grailRows,
      snapshots,
      wears: wearRows,
      now: new Date(),
      replicasEnabled: user?.replicasEnabled ?? false,
    });

    return c.json({ analytics });
  });
