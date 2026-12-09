import { describe, expect, test } from 'bun:test';
import type { VariantPrice } from './schemas/pricing';
import {
  inferSizeSystem,
  inPrimarySizeSystem,
  matchVariantPrice,
  normalizeSizeValue,
  primarySizeSystem,
} from './sizes';
import type { SizeSystem } from './types';

function variant(
  size: string,
  price: number,
  sizeSystem: SizeSystem | null = 'mens',
): VariantPrice {
  return { size, sizeType: null, sizeSystem, price, variantId: `v-${size}-${sizeSystem}` };
}

const variants = [
  variant('10', 250),
  variant('10.5', 255),
  variant('8', 280, 'womens'),
  variant('5', 150, 'youth'),
  variant('5C', 90, null),
];

describe('normalizeSizeValue', () => {
  test('normalizes whole and half sizes', () => {
    expect(normalizeSizeValue(10)).toBe('10');
    expect(normalizeSizeValue('10.0')).toBe('10');
    expect(normalizeSizeValue(10.5)).toBe('10.5');
    expect(normalizeSizeValue(' 8W ')).toBe('8W');
  });
});

describe('matchVariantPrice', () => {
  test('matches a stored size to its variant in the same size system', () => {
    expect(matchVariantPrice(10, 'mens', variants)?.price).toBe(250);
    expect(matchVariantPrice(10.5, 'mens', variants)?.variantId).toBe('v-10.5-mens');
    expect(matchVariantPrice(8, 'womens', variants)?.price).toBe(280);
    expect(matchVariantPrice(5, 'youth', variants)?.price).toBe(150);
  });

  test('does not match a size in another size system', () => {
    expect(matchVariantPrice(8, 'mens', variants)).toBeNull();
    expect(matchVariantPrice(10, 'womens', variants)).toBeNull();
    expect(matchVariantPrice(5, 'mens', variants)).toBeNull();
  });

  test('returns null for missing or unknown sizes', () => {
    expect(matchVariantPrice(undefined, 'mens', variants)).toBeNull();
    expect(matchVariantPrice(Number.NaN, 'mens', variants)).toBeNull();
    expect(matchVariantPrice(13, 'mens', variants)).toBeNull();
  });
});

describe('primarySizeSystem', () => {
  test("prefers men's, then women's, then youth", () => {
    expect(primarySizeSystem(['youth', 'womens', 'mens'])).toBe('mens');
    expect(primarySizeSystem(['youth', 'womens', null])).toBe('womens');
    expect(primarySizeSystem(['youth'])).toBe('youth');
    expect(primarySizeSystem([null])).toBe('mens');
    expect(primarySizeSystem([])).toBe('mens');
  });
});

describe('inPrimarySizeSystem', () => {
  test("keeps only the main size system's prices", () => {
    expect(inPrimarySizeSystem(variants).map((entry) => entry.size)).toEqual(['10', '10.5']);
    expect(
      inPrimarySizeSystem([variant('8', 280, 'womens'), variant('5', 150, 'youth')]).map(
        (entry) => entry.size,
      ),
    ).toEqual(['8']);
    expect(inPrimarySizeSystem([])).toEqual([]);
  });
});

describe('inferSizeSystem', () => {
  test("is womens for a women's-only release", () => {
    expect(inferSizeSystem([variant('8', 200, 'womens'), variant('8.5', 210, 'womens')])).toBe(
      'womens',
    );
  });

  test('is youth for a youth-only release', () => {
    expect(inferSizeSystem([variant('5', 150, 'youth'), variant('5C', 90, null)])).toBe('youth');
  });

  test("is mens for unisex releases, men's releases and products without prices", () => {
    expect(inferSizeSystem(variants)).toBe('mens');
    expect(inferSizeSystem([variant('10', 250)])).toBe('mens');
    expect(inferSizeSystem([])).toBe('mens');
  });
});
