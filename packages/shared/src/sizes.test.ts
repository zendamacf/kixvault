import { describe, expect, test } from 'bun:test';
import type { VariantPrice } from './schemas/pricing';
import { inferSizeSystem, matchVariantPrice, normalizeSizeValue } from './sizes';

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

describe('inferSizeSystem', () => {
  test("is womens when every variant is a women's size", () => {
    expect(
      inferSizeSystem([
        { size: '8', sizeType: 'us w', price: 200, variantId: 'v-8' },
        { size: '8.5', sizeType: 'US W', price: 210, variantId: 'v-8.5' },
      ]),
    ).toBe('womens');
  });

  test("is mens for unisex releases, men's releases and products without prices", () => {
    expect(inferSizeSystem(variants)).toBe('mens');
    expect(
      inferSizeSystem([
        { size: '10', sizeType: 'us m', price: 250, variantId: 'v-10' },
        { size: '8W', sizeType: 'us w', price: 260, variantId: 'v-8w' },
      ]),
    ).toBe('mens');
    expect(inferSizeSystem([])).toBe('mens');
  });
});
