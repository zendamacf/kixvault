import { describe, expect, test } from 'bun:test';
import { locationFilterSchema, locationInputSchema } from './location';

describe('locationInputSchema', () => {
  test('trims the name', () => {
    expect(locationInputSchema.parse({ name: '  Hall closet ' })).toEqual({ name: 'Hall closet' });
  });

  test('refuses an empty or too long name', () => {
    expect(locationInputSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(locationInputSchema.safeParse({ name: 'a'.repeat(101) }).success).toBe(false);
  });
});

describe('locationFilterSchema', () => {
  test('accepts a location id or none', () => {
    expect(locationFilterSchema.safeParse('none').success).toBe(true);
    expect(locationFilterSchema.safeParse('11111111-1111-4111-8111-111111111111').success).toBe(
      true,
    );
    expect(locationFilterSchema.safeParse('closet').success).toBe(false);
  });
});
