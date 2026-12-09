import { describe, expect, test } from 'bun:test';
import type { VariantPrice } from './schemas/pricing';
import { matchVariantPrice, normalizeSizeValue } from './sizes';

function variant(size: string, price: number): VariantPrice {
  return { size, sizeType: 'us m', price, variantId: `v-${size}` };
}

const variants = [variant('10', 250), variant('10.5', 255), variant('13W', 280)];

describe('normalizeSizeValue', () => {
  test('normalizes whole and half sizes', () => {
    expect(normalizeSizeValue(10)).toBe('10');
    expect(normalizeSizeValue('10.0')).toBe('10');
    expect(normalizeSizeValue(10.5)).toBe('10.5');
    expect(normalizeSizeValue(' 8W ')).toBe('8W');
  });
});

describe('matchVariantPrice', () => {
  test('matches a stored size to its variant', () => {
    expect(matchVariantPrice(10, variants)?.price).toBe(250);
    expect(matchVariantPrice(10.5, variants)?.variantId).toBe('v-10.5');
  });

  test('returns null for missing or unknown sizes', () => {
    expect(matchVariantPrice(undefined, variants)).toBeNull();
    expect(matchVariantPrice(Number.NaN, variants)).toBeNull();
    expect(matchVariantPrice(13, variants)).toBeNull();
  });
});
