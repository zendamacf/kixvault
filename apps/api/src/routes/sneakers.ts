import { zValidator } from '@hono/zod-validator';
import { sneakers, sneakerWears } from '@kixvault/db';
import {
  createSneakerFromCatalogSchema,
  createSneakerSchema,
  exportSneakersQuerySchema,
  inferSizeSystem,
  listSneakersQuerySchema,
  retireSneakerSchema,
  updateSneakerSchema,
} from '@kixvault/shared';
import { and, asc, desc, eq, isNotNull, isNull, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import {
  formatSneakerAuditMetadata,
  recordAuditEvent,
  recordSneakerCreatedAuditEvent,
} from '../lib/audit';
import { CatalogProductNotFoundError, CatalogSearchError } from '../lib/catalog';
import { getRequestClientIp } from '../lib/client-ip';
import { db } from '../lib/db';
import { enqueueImageFetches } from '../lib/image-fetch-queue';
import { isKicksdbConfigured } from '../lib/kicksdb';
import { buildLocationCondition, getLocationError } from '../lib/locations';
import {
  getCatalogProductWithPrices,
  getPriceSnapshotsForSneaker,
  storeProductPrices,
} from '../lib/pricing';
import {
  getReplicaDepartureError,
  resolveNewSneakerReplica,
  resolveReplicaUpdate,
} from '../lib/replicas';
import { formatExportFilename, streamSneakerExport } from '../lib/sneaker-export';
import { replaceSneakerGallery360Images } from '../lib/sneaker-gallery-360-images';
import { getPrimaryImagesForSneakerIds, replaceSneakerPrimaryImage } from '../lib/sneaker-images';
import {
  buildAuthenticityCondition,
  buildRestoreUpdate,
  buildRetireUpdate,
  buildSneakerSearchCondition,
  buildSneakerUpdate,
  buildStatusCondition,
  formatSneakersWithPricing,
  formatSneakerWithPricing,
  getCatalogLinkedModelFieldViolations,
  isRetired,
  needsSneakerPriceSeed,
  parsePurchaseDate,
  parseSneakerId,
  seedSneakerPrices,
} from '../lib/sneakers';
import { clearMatchingWishlistItemsForSneaker } from '../lib/wishlist-match';
import { catalogFromCatalogRateLimit } from '../middleware/catalog-rate-limit';
import { sneakerExportRateLimit } from '../middleware/export-rate-limit';
import { requireAuth, sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

export const sneakerRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .use(requireAuth)
  .get('/', zValidator('query', listSneakersQuerySchema), async (c) => {
    const user = c.get('user');
    const query = c.req.valid('query');

    const filters = [eq(sneakers.userId, user?.id ?? '')];

    const searchCondition = query.search ? buildSneakerSearchCondition(query.search) : undefined;

    if (searchCondition) {
      filters.push(searchCondition);
    }

    if (query.condition) {
      filters.push(eq(sneakers.condition, query.condition));
    }

    const statusCondition = buildStatusCondition(query.status);

    if (statusCondition) {
      filters.push(statusCondition);
    }

    if (query.departureType) {
      filters.push(eq(sneakers.departureType, query.departureType));
    }

    const authenticityCondition = buildAuthenticityCondition(query.authenticity);

    if (authenticityCondition) {
      filters.push(authenticityCondition);
    }

    if (query.location) {
      filters.push(buildLocationCondition(query.location));
    }

    const sortColumn = {
      created_at: sneakers.createdAt,
      purchase_date: sneakers.purchaseDate,
      purchase_price: sneakers.purchasePrice,
      brand: sneakers.brand,
      departed_on: sneakers.departedOn,
      wear_count: sql`(select count(*) from ${sneakerWears} where ${sneakerWears.sneakerId} = ${sneakers.id})`,
    }[query.sort];

    const orderBy = query.order === 'asc' ? asc(sortColumn) : desc(sortColumn);

    const rows = await db
      .select()
      .from(sneakers)
      .where(and(...filters))
      .orderBy(orderBy);

    return c.json({ sneakers: await formatSneakersWithPricing(rows) });
  })
  .get(
    '/export',
    sneakerExportRateLimit,
    zValidator('query', exportSneakersQuerySchema),
    async (c) => {
      const userId = c.get('user')?.id ?? '';

      // No sneaker data in the event: it only records that an export happened.
      await recordAuditEvent({
        userId,
        action: 'sneakers.export',
        metadata: { format: c.req.valid('query').format },
        ip: getRequestClientIp(c),
      });

      c.header('Content-Type', 'text/csv; charset=utf-8');
      c.header('Content-Disposition', `attachment; filename="${formatExportFilename()}"`);
      c.header('Cache-Control', 'no-store');

      return stream(c, async (out) => {
        const encoder = new TextEncoder();

        for await (const chunk of streamSneakerExport(userId)) {
          await out.write(encoder.encode(chunk));
        }
      });
    },
  )
  .post(
    '/from-catalog',
    catalogFromCatalogRateLimit,
    zValidator('json', createSneakerFromCatalogSchema),
    async (c) => {
      if (!isKicksdbConfigured()) {
        return c.json({ error: 'Catalog is not configured' }, 503);
      }

      const user = c.get('user');
      const input = c.req.valid('json');
      const replica = resolveNewSneakerReplica(input, user?.replicasEnabled ?? false);

      if (!replica.ok) {
        return c.json({ error: replica.error }, 422);
      }

      const locationError = await getLocationError(user?.id ?? '', input.locationId);

      if (locationError) {
        return c.json({ error: locationError }, 422);
      }

      try {
        const { product: catalogProduct, variantPrices } = await getCatalogProductWithPrices(
          input.catalogSource,
          input.catalogId,
        );

        const [row] = await db
          .insert(sneakers)
          .values({
            userId: user?.id ?? '',
            brand: catalogProduct.brand,
            model: catalogProduct.model,
            colorway: catalogProduct.colorway,
            nickname: catalogProduct.nickname,
            size: input.size.toString(),
            sizeSystem: input.sizeSystem ?? inferSizeSystem(variantPrices),
            condition: input.condition,
            purchasePrice: input.purchasePrice?.toString() ?? null,
            purchaseDate: parsePurchaseDate(input.purchaseDate),
            notes: input.notes ?? null,
            locationId: input.locationId ?? null,
            sku: catalogProduct.sku,
            catalogSource: catalogProduct.catalogSource,
            catalogId: catalogProduct.catalogId,
            releaseDate: parsePurchaseDate(catalogProduct.releaseDate),
            description: catalogProduct.description,
            ...replica.value,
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

        // Nothing reads prices for a rep, so storing them would only grow the price tables.
        if (!row.isReplica) {
          await storeProductPrices({
            catalogSource: catalogProduct.catalogSource,
            sku: catalogProduct.sku,
            variantPrices,
            sizes: [{ size: input.size, sizeSystem: row.sizeSystem }],
          });
        }

        const clearedGrails = await clearMatchingWishlistItemsForSneaker(user?.id ?? '', row);

        await recordSneakerCreatedAuditEvent({
          userId: user?.id ?? '',
          sneaker: row,
          clearedGrails,
          ip: getRequestClientIp(c),
        });

        return c.json(
          {
            sneaker: await formatSneakerWithPricing(row),
            ...(clearedGrails.length > 0 ? { clearedGrails } : {}),
          },
          201,
        );
      } catch (error) {
        if (error instanceof CatalogProductNotFoundError) {
          return c.json({ error: error.message }, 404);
        }

        if (error instanceof CatalogSearchError) {
          const status =
            error.status >= 400 && error.status < 600
              ? (error.status as ContentfulStatusCode)
              : 502;

          return c.json({ error: 'Failed to fetch catalog product' }, status);
        }

        throw error;
      }
    },
  )
  .get('/:id/price-history', async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [row] = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')));

    if (!row) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    const history = await getPriceSnapshotsForSneaker(row);

    return c.json({ history });
  })
  .get('/:id', async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [row] = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')));

    if (!row) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    return c.json({ sneaker: await formatSneakerWithPricing(row) });
  })
  .post('/custom', zValidator('json', createSneakerSchema), async (c) => {
    const user = c.get('user');
    const input = c.req.valid('json');
    const replica = resolveNewSneakerReplica(input, user?.replicasEnabled ?? false);

    if (!replica.ok) {
      return c.json({ error: replica.error }, 422);
    }

    const locationError = await getLocationError(user?.id ?? '', input.locationId);

    if (locationError) {
      return c.json({ error: locationError }, 422);
    }

    const [row] = await db
      .insert(sneakers)
      .values({
        userId: user?.id ?? '',
        brand: input.brand,
        model: input.model,
        colorway: input.colorway ?? null,
        nickname: input.nickname ?? null,
        size: input.size.toString(),
        sizeSystem: input.sizeSystem,
        condition: input.condition,
        purchasePrice: input.purchasePrice?.toString() ?? null,
        purchaseDate: parsePurchaseDate(input.purchaseDate),
        notes: input.notes ?? null,
        locationId: input.locationId ?? null,
        sku: input.sku ?? null,
        catalogSource: input.catalogSource ?? null,
        catalogId: input.catalogId ?? null,
        releaseDate: parsePurchaseDate(input.releaseDate),
        description: input.description ?? null,
        ...replica.value,
      })
      .returning();

    if (input.primaryImage) {
      const primaryImage = await replaceSneakerPrimaryImage(row.id, input.primaryImage);

      if (primaryImage) {
        enqueueImageFetches([primaryImage.id]);
      }
    }

    const clearedGrails = await clearMatchingWishlistItemsForSneaker(user?.id ?? '', row);

    await recordSneakerCreatedAuditEvent({
      userId: user?.id ?? '',
      sneaker: row,
      clearedGrails,
      ip: getRequestClientIp(c),
    });

    return c.json(
      {
        sneaker: await formatSneakerWithPricing(row),
        ...(clearedGrails.length > 0 ? { clearedGrails } : {}),
      },
      201,
    );
  })
  .patch('/:id', zValidator('json', updateSneakerSchema), async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));
    const input = c.req.valid('json');

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [existing] = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')));

    if (!existing) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    const primaryImagesBySneakerId = await getPrimaryImagesForSneakerIds([existing.id]);
    const existingPrimaryImage = primaryImagesBySneakerId.get(existing.id) ?? null;

    const violations = getCatalogLinkedModelFieldViolations(existing, input, existingPrimaryImage);

    if (violations.length > 0) {
      return c.json(
        {
          error: `Cannot update ${violations.join(', ')} for catalog-linked sneakers`,
        },
        400,
      );
    }

    const replicaUpdate = resolveReplicaUpdate(existing, input, user?.replicasEnabled ?? false);

    if (!replicaUpdate.ok) {
      return c.json({ error: replicaUpdate.error }, 422);
    }

    if (input.locationId && isRetired(existing)) {
      return c.json({ error: 'A retired pair cannot have a location' }, 422);
    }

    const locationError = await getLocationError(user?.id ?? '', input.locationId);

    if (locationError) {
      return c.json({ error: locationError }, 422);
    }

    const updates = { ...buildSneakerUpdate(existing, input), ...replicaUpdate.value };
    const isCatalogLinked = Boolean(existing.sku);
    const shouldReplacePrimaryImage = !isCatalogLinked && input.primaryImage !== undefined;

    if (Object.keys(updates).length === 0 && !shouldReplacePrimaryImage) {
      return c.json({ sneaker: await formatSneakerWithPricing(existing) });
    }

    const [row] =
      Object.keys(updates).length > 0
        ? await db.update(sneakers).set(updates).where(eq(sneakers.id, id)).returning()
        : [existing];

    if (needsSneakerPriceSeed(existing, row)) {
      await seedSneakerPrices(row);
    }

    if (shouldReplacePrimaryImage) {
      const primaryImage = await replaceSneakerPrimaryImage(id, input.primaryImage);

      if (primaryImage) {
        enqueueImageFetches([primaryImage.id]);
      }
    }

    await recordAuditEvent({
      userId: user?.id ?? '',
      action: 'sneaker.updated',
      resourceType: 'sneaker',
      resourceId: row.id,
      // The batch is free text like notes, so only the flag goes in the log.
      metadata: {
        ...formatSneakerAuditMetadata(row),
        ...(row.isReplica !== existing.isReplica ? { isReplica: row.isReplica } : {}),
      },
      ip: getRequestClientIp(c),
    });

    return c.json({ sneaker: await formatSneakerWithPricing(row) });
  })
  .post('/:id/retire', zValidator('json', retireSneakerSchema), async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));
    const input = c.req.valid('json');

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [existing] = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')));

    if (!existing) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    if (isRetired(existing)) {
      return c.json({ error: 'Sneaker is already retired' }, 409);
    }

    const departureError = getReplicaDepartureError(existing, input.departureType);

    if (departureError) {
      return c.json({ error: departureError }, 422);
    }

    // The null check keeps two quick retire requests from both succeeding.
    const [row] = await db
      .update(sneakers)
      .set(buildRetireUpdate(input))
      .where(
        and(
          eq(sneakers.id, id),
          eq(sneakers.userId, user?.id ?? ''),
          isNull(sneakers.departureType),
        ),
      )
      .returning();

    if (!row) {
      return c.json({ error: 'Sneaker is already retired' }, 409);
    }

    // The sale price and notes stay out of the audit log on purpose.
    await recordAuditEvent({
      userId: user?.id ?? '',
      action: 'sneaker.retired',
      resourceType: 'sneaker',
      resourceId: row.id,
      metadata: { ...formatSneakerAuditMetadata(row), departureType: input.departureType },
      ip: getRequestClientIp(c),
    });

    return c.json({ sneaker: await formatSneakerWithPricing(row) });
  })
  .post('/:id/restore', async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [existing] = await db
      .select()
      .from(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')));

    if (!existing) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    if (!isRetired(existing)) {
      return c.json({ error: 'Sneaker is not retired' }, 409);
    }

    const [row] = await db
      .update(sneakers)
      .set(buildRestoreUpdate())
      .where(
        and(
          eq(sneakers.id, id),
          eq(sneakers.userId, user?.id ?? ''),
          isNotNull(sneakers.departureType),
        ),
      )
      .returning();

    if (!row) {
      return c.json({ error: 'Sneaker is not retired' }, 409);
    }

    await recordAuditEvent({
      userId: user?.id ?? '',
      action: 'sneaker.restored',
      resourceType: 'sneaker',
      resourceId: row.id,
      metadata: formatSneakerAuditMetadata(row),
      ip: getRequestClientIp(c),
    });

    return c.json({ sneaker: await formatSneakerWithPricing(row) });
  })
  .delete('/:id', async (c) => {
    const user = c.get('user');
    const id = parseSneakerId(c.req.param('id'));

    if (!id) {
      return c.json({ error: 'Invalid sneaker id' }, 400);
    }

    const [row] = await db
      .delete(sneakers)
      .where(and(eq(sneakers.id, id), eq(sneakers.userId, user?.id ?? '')))
      .returning({
        id: sneakers.id,
        brand: sneakers.brand,
        model: sneakers.model,
      });

    if (!row) {
      return c.json({ error: 'Sneaker not found' }, 404);
    }

    await recordAuditEvent({
      userId: user?.id ?? '',
      action: 'sneaker.deleted',
      resourceType: 'sneaker',
      resourceId: row.id,
      metadata: formatSneakerAuditMetadata(row),
      ip: getRequestClientIp(c),
    });

    return c.json({ success: true });
  });
