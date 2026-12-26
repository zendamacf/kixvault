import { describe, expect, mock, test } from 'bun:test';

mock.module('./db', () => ({ db: {} }));

const { getLocationError, getLocationsForSneakers, isUniqueViolation } = await import(
  './locations'
);

describe('isUniqueViolation', () => {
  test('finds the Postgres code on the error or on its cause', () => {
    const driverError = Object.assign(new Error('duplicate key'), { code: '23505' });

    expect(isUniqueViolation(driverError)).toBe(true);
    expect(isUniqueViolation(new Error('Failed query', { cause: driverError }))).toBe(true);
  });

  test('ignores other errors', () => {
    expect(isUniqueViolation(Object.assign(new Error('fk'), { code: '23503' }))).toBe(false);
    expect(isUniqueViolation(new Error('Connection lost'))).toBe(false);
    expect(isUniqueViolation(null)).toBe(false);
  });
});

describe('location lookups', () => {
  test('do not query when there is no location', async () => {
    expect(await getLocationError('user-1', null)).toBeNull();
    expect(await getLocationError('user-1', undefined)).toBeNull();
    expect(await getLocationsForSneakers([{ locationId: null }])).toEqual(new Map());
  });
});
