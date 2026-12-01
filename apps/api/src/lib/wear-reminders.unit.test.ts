import { describe, expect, mock, test } from 'bun:test';

mock.module('./env', () => ({
  env: { databaseUrl: 'postgresql://example.com/db', port: 3000, isProduction: false },
}));
mock.module('./db', () => ({ db: {} }));

const { buildWearReminderNotifications } = await import('./wear-reminders');

function pair(userId: string, n: number, lastWornOn: string | null = null) {
  return {
    sneakerId: `00000000-0000-4000-8000-00000000000${n}`,
    userId,
    brand: 'Nike',
    model: `Model ${n}`,
    lastWornOn,
  };
}

describe('buildWearReminderNotifications', () => {
  test('sends one notification per pair when 3 or fewer are due', () => {
    const result = buildWearReminderNotifications([
      pair('user-1', 1, '2026-01-02'),
      pair('user-1', 2),
      pair('user-1', 3),
    ]);

    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({
      userId: 'user-1',
      type: 'wear_reminder',
      data: {
        sneakerId: '00000000-0000-4000-8000-000000000001',
        label: 'Nike Model 1',
        lastWornOn: '2026-01-02',
      },
    });
  });

  test('bundles pairs when more than 3 are due, in the given order', () => {
    const result = buildWearReminderNotifications([1, 2, 3, 4].map((n) => pair('user-1', n)));

    expect(result).toEqual([
      {
        userId: 'user-1',
        type: 'wear_reminder_bundle',
        data: {
          sneakerIds: [1, 2, 3, 4].map((n) => `00000000-0000-4000-8000-00000000000${n}`),
        },
      },
    ]);
  });

  test('decides per user', () => {
    const result = buildWearReminderNotifications([
      ...[1, 2, 3, 4].map((n) => pair('user-1', n)),
      pair('user-2', 5),
    ]);

    expect(result.map((item) => [item.userId, item.type])).toEqual([
      ['user-1', 'wear_reminder_bundle'],
      ['user-2', 'wear_reminder'],
    ]);
  });

  test('returns nothing when no pairs are due', () => {
    expect(buildWearReminderNotifications([])).toEqual([]);
  });
});
