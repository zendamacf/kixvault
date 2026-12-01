import { beforeEach, describe, expect, mock, test } from 'bun:test';

const VALID_ID = '11111111-1111-4111-8111-111111111111';

const mockList = mock(async () => ({ notifications: [], unreadCount: 0 }));
const mockMarkRead = mock(async () => true);
const mockMarkAllRead = mock(async () => {});

mock.module('../lib/notifications', () => ({
  listNotificationsForUser: mockList,
  markNotificationRead: mockMarkRead,
  markAllNotificationsRead: mockMarkAllRead,
}));

mock.module('../middleware/session', () => ({
  sessionMiddleware: async (
    c: { set: (key: 'user' | 'session', value: unknown) => void },
    next: () => Promise<void>,
  ) => {
    c.set('user', { id: 'user-1', email: 'user@example.com' });
    c.set('session', { id: 'session-1', fresh: false });
    await next();
  },
  requireAuth: async (_c: unknown, next: () => Promise<void>) => next(),
}));

const { notificationRoutes } = await import('./notifications');

describe('notification routes', () => {
  beforeEach(() => {
    mockList.mockClear();
    mockMarkRead.mockClear();
    mockMarkAllRead.mockClear();
  });

  test('GET / lists with default paging', async () => {
    const response = await notificationRoutes.request('/');

    expect(response.status).toBe(200);
    expect(mockList).toHaveBeenCalledWith('user-1', { limit: 20, offset: 0 });
  });

  test('GET / returns 400 for a limit over 50', async () => {
    const response = await notificationRoutes.request('/?limit=51');

    expect(response.status).toBe(400);
  });

  test('POST /:id/read returns 400 for invalid ids', async () => {
    const response = await notificationRoutes.request('/not-a-uuid/read', { method: 'POST' });

    expect(response.status).toBe(400);
    expect(mockMarkRead).not.toHaveBeenCalled();
  });

  test('POST /:id/read returns 404 when the notification is not found', async () => {
    mockMarkRead.mockResolvedValueOnce(false);
    const response = await notificationRoutes.request(`/${VALID_ID}/read`, { method: 'POST' });

    expect(response.status).toBe(404);
  });

  test('POST /:id/read returns 204', async () => {
    const response = await notificationRoutes.request(`/${VALID_ID}/read`, { method: 'POST' });

    expect(response.status).toBe(204);
    expect(mockMarkRead).toHaveBeenCalledWith('user-1', VALID_ID);
  });

  test('POST /read-all returns 204', async () => {
    const response = await notificationRoutes.request('/read-all', { method: 'POST' });

    expect(response.status).toBe(204);
    expect(mockMarkAllRead).toHaveBeenCalledWith('user-1');
  });
});
