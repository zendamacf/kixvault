import { describe, expect, test } from 'bun:test';
import { listNotificationsQuerySchema, notificationIdParamSchema } from './notification';

describe('notification schemas', () => {
  test('listNotificationsQuerySchema applies defaults', () => {
    expect(listNotificationsQuerySchema.parse({})).toEqual({ limit: 20, offset: 0 });
  });

  test('listNotificationsQuerySchema rejects a limit over 50', () => {
    expect(listNotificationsQuerySchema.safeParse({ limit: 51 }).success).toBe(false);
  });

  test('notificationIdParamSchema requires a uuid', () => {
    expect(notificationIdParamSchema.safeParse({ id: 'abc' }).success).toBe(false);
  });
});
