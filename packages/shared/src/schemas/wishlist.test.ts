import { describe, expect, test } from 'bun:test';
import {
  createWishlistFromCatalogSchema,
  createWishlistItemSchema,
  moveWishlistToCollectionSchema,
  updateWishlistItemSchema,
} from './wishlist';

describe('wishlist schemas', () => {
  test('createWishlistItemSchema applies default priority', () => {
    expect(
      createWishlistItemSchema.parse({
        brand: 'Nike',
        model: 'Dunk Low',
      }),
    ).toMatchObject({ priority: 'medium' });
  });

  test('createWishlistFromCatalogSchema requires catalog fields', () => {
    expect(() =>
      createWishlistFromCatalogSchema.parse({
        catalogSource: 'kicksdb:stockx',
        catalogId: 'air-max-1',
      }),
    ).not.toThrow();
  });

  test('moveWishlistToCollectionSchema requires size and condition', () => {
    expect(() =>
      moveWishlistToCollectionSchema.parse({
        size: 10,
        condition: 'deadstock',
      }),
    ).not.toThrow();
  });

  test('updateWishlistItemSchema allows partial PATCH bodies', () => {
    expect(updateWishlistItemSchema.parse({ priority: 'low' })).toMatchObject({ priority: 'low' });
    expect(updateWishlistItemSchema.parse({ notes: 'Updated' })).toMatchObject({
      notes: 'Updated',
    });
    expect(updateWishlistItemSchema.parse({})).toEqual({});
  });

  test('targetSize is optional and coerced to a number', () => {
    expect(createWishlistItemSchema.parse({ brand: 'Nike', model: 'Dunk' }).targetSize).toBe(
      undefined,
    );
    expect(
      createWishlistItemSchema.parse({ brand: 'Nike', model: 'Dunk', targetSize: '10.5' })
        .targetSize,
    ).toBe(10.5);
    expect(
      createWishlistFromCatalogSchema.parse({
        catalogSource: 'kicksdb:stockx',
        catalogId: 'air-max-1',
        targetSize: 9,
      }).targetSize,
    ).toBe(9);
  });

  test('targetSize can be cleared and rejects invalid sizes', () => {
    expect(updateWishlistItemSchema.parse({ targetSize: null })).toEqual({ targetSize: null });
    expect(updateWishlistItemSchema.parse({ targetSize: '' })).toEqual({ targetSize: null });
    expect(() => updateWishlistItemSchema.parse({ targetSize: 0 })).toThrow();
    expect(() => updateWishlistItemSchema.parse({ targetSize: 120 })).toThrow();
  });
});
