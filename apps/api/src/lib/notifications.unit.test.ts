import { describe, expect, mock, test } from 'bun:test';

mock.module('./env', () => ({
  env: { databaseUrl: 'postgresql://example.com/db', port: 3000, isProduction: false },
}));
mock.module('./db', () => ({ db: {} }));

const { getNotificationSneakerIds } = await import('./notifications');

describe('getNotificationSneakerIds', () => {
  test('returns the pair of a single wear reminder', () => {
    expect(getNotificationSneakerIds('wear_reminder', { sneakerId: 'a' })).toEqual(['a']);
  });

  test('returns only the first pair of a bundle', () => {
    expect(
      getNotificationSneakerIds('wear_reminder_bundle', { sneakerIds: ['a', 'b', 'c', 'd'] }),
    ).toEqual(['a']);
  });

  test('returns nothing for other types or bad data', () => {
    expect(getNotificationSneakerIds('welcome', {})).toEqual([]);
    expect(getNotificationSneakerIds('wear_reminder', {})).toEqual([]);
    expect(getNotificationSneakerIds('wear_reminder_bundle', { sneakerIds: 'a' })).toEqual([]);
  });
});
