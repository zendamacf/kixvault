import { zValidator } from '@hono/zod-validator';
import { listNotificationsQuerySchema, notificationIdParamSchema } from '@kixvault/shared';
import { Hono } from 'hono';
import {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} from '../lib/notifications';
import { requireAuth, sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

export const notificationRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .use(requireAuth)
  .get('/', zValidator('query', listNotificationsQuerySchema), async (c) => {
    const user = c.get('user');
    const query = c.req.valid('query');

    return c.json(await listNotificationsForUser(user?.id ?? '', query));
  })
  .post('/read-all', async (c) => {
    const user = c.get('user');
    await markAllNotificationsRead(user?.id ?? '');

    return c.body(null, 204);
  })
  .post('/:id/read', zValidator('param', notificationIdParamSchema), async (c) => {
    const user = c.get('user');
    const { id } = c.req.valid('param');

    if (!(await markNotificationRead(user?.id ?? '', id))) {
      return c.json({ error: 'Notification not found' }, 404);
    }

    return c.body(null, 204);
  });
