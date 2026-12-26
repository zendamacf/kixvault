import { zValidator } from '@hono/zod-validator';
import { locationIdParamSchema, locationInputSchema } from '@kixvault/shared';
import { Hono } from 'hono';
import {
  createLocation,
  deleteLocation,
  listLocationsForUser,
  renameLocation,
} from '../lib/locations';
import { requireAuth, sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

const DUPLICATE_ERROR = 'You already have a location with this name';

export const locationRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .use(requireAuth)
  .get('/', async (c) => {
    const user = c.get('user');

    return c.json({ locations: await listLocationsForUser(user?.id ?? '') });
  })
  .post('/', zValidator('json', locationInputSchema), async (c) => {
    const user = c.get('user');
    const location = await createLocation(user?.id ?? '', c.req.valid('json').name);

    if (!location) {
      return c.json({ error: DUPLICATE_ERROR }, 409);
    }

    return c.json({ location }, 201);
  })
  .patch(
    '/:id',
    zValidator('param', locationIdParamSchema),
    zValidator('json', locationInputSchema),
    async (c) => {
      const user = c.get('user');
      const { id } = c.req.valid('param');
      const result = await renameLocation(user?.id ?? '', id, c.req.valid('json').name);

      if (!result.ok) {
        return result.reason === 'duplicate'
          ? c.json({ error: DUPLICATE_ERROR }, 409)
          : c.json({ error: 'Location not found' }, 404);
      }

      return c.json({ location: result.location });
    },
  )
  .delete('/:id', zValidator('param', locationIdParamSchema), async (c) => {
    const user = c.get('user');

    if (!(await deleteLocation(user?.id ?? '', c.req.valid('param').id))) {
      return c.json({ error: 'Location not found' }, 404);
    }

    return c.json({ success: true });
  });
