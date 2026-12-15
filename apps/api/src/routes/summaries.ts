import { zValidator } from '@hono/zod-validator';
import { sneakers } from '@kixvault/db';
import {
  type MonthlySummaryPair,
  type MonthlySummaryResponse,
  monthlySummaryDataSchema,
  summaryMonthParamSchema,
} from '@kixvault/shared';
import { and, eq, inArray } from 'drizzle-orm';
import { Hono } from 'hono';
import { db } from '../lib/db';
import { getMonthlySummary } from '../lib/monthly-summary';
import { buildSneakerImagePublicUrl } from '../lib/sneaker-image-urls';
import { getPrimaryImagesForSneakerIds } from '../lib/sneaker-images';
import { requireAuth, sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

export const summaryRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .use(requireAuth)
  .get('/:month', zValidator('param', summaryMonthParamSchema), async (c) => {
    const userId = c.get('user')?.id ?? '';
    const { month } = c.req.valid('param');
    const found = await getMonthlySummary(userId, month);
    const parsed = found ? monthlySummaryDataSchema.safeParse(found.row.data) : null;

    if (!found || !parsed?.success) {
      return c.json({ error: 'Summary not found' }, 404);
    }

    const data = parsed.data;
    const ids = [
      ...new Set([...data.added, ...data.retired, ...data.mostWorn].map((pair) => pair.sneakerId)),
    ];
    // Only the user's own pairs that still exist get an image and a link.
    const owned =
      ids.length > 0
        ? await db
            .select({ id: sneakers.id })
            .from(sneakers)
            .where(and(eq(sneakers.userId, userId), inArray(sneakers.id, ids)))
        : [];
    const ownedIds = new Set(owned.map((row) => row.id));
    const images = await getPrimaryImagesForSneakerIds([...ownedIds]);

    const toPair = (pair: { sneakerId: string; label: string }): MonthlySummaryPair => {
      const image = images.get(pair.sneakerId);
      return {
        sneakerId: pair.sneakerId,
        label: pair.label,
        imageUrl: image ? buildSneakerImagePublicUrl(image) : null,
        available: ownedIds.has(pair.sneakerId),
      };
    };

    const response: MonthlySummaryResponse = {
      month,
      previousMonth: found.previousMonth,
      nextMonth: found.nextMonth,
      summary: {
        marketValue: data.marketValue,
        wears: data.wears,
        pairsWorn: data.pairsWorn,
        pairsInVault: data.pairsInVault,
        previousWears: data.previousWears,
        dailyWears: data.dailyWears,
        added: data.added.map(toPair),
        retired: data.retired.map(toPair),
        mostWorn: data.mostWorn.map((pair) => ({ ...toPair(pair), count: pair.count })),
      },
    };

    return c.json(response);
  });
