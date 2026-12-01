import { describe, expect, test } from 'bun:test';
import {
  listNotificationsQuerySchema,
  notificationDataSchemas,
  notificationIdParamSchema,
} from './notification';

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

  test('wear_reminder accepts a pair that was never worn', () => {
    const data = {
      sneakerId: '00000000-0000-4000-8000-000000000001',
      label: 'Nike Air Max 1',
      lastWornOn: null,
    };
    expect(notificationDataSchemas.wear_reminder.safeParse(data).success).toBe(true);
  });

  test('wear_reminder_bundle requires at least one pair', () => {
    expect(notificationDataSchemas.wear_reminder_bundle.safeParse({ sneakerIds: [] }).success).toBe(
      false,
    );
  });
});
