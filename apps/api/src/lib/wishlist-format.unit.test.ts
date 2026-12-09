import { describe, expect, test } from 'bun:test';
import type { wishlistItems } from '@kixvault/db';
import { formatWishlistItem, parseWishlistId } from './wishlist-format';

const baseRow: typeof wishlistItems.$inferSelect = {
  id: '11111111-1111-4111-8111-111111111111',
  userId: 'user-1',
  brand: 'Nike',
  model: 'Dunk Low',
  colorway: 'Panda',
  targetSize: '10',
  targetSizeSystem: 'mens',
  priority: 'medium',
  notes: null,
  sku: 'SKU-1',
  catalogSource: 'kicksdb:stockx',
  catalogId: 'nike-dunk-low',
  nickname: 'Panda',
  releaseDate: new Date('2020-03-01T00:00:00.000Z'),
  description: 'Classic',
  imageUrl: 'https://images.example.com/dunk.png',
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  updatedAt: new Date('2026-01-02T00:00:00.000Z'),
};

describe('parseWishlistId', () => {
  test('accepts valid UUIDs', () => {
    expect(parseWishlistId('11111111-1111-4111-8111-111111111111')).toBe(
      '11111111-1111-4111-8111-111111111111',
    );
  });

  test('rejects invalid ids', () => {
    expect(parseWishlistId('not-a-uuid')).toBeNull();
    expect(parseWishlistId('11111111-1111-6111-8111-111111111111')).toBeNull();
  });
});

describe('formatWishlistItem', () => {
  test('maps database rows to API items', () => {
    expect(formatWishlistItem(baseRow)).toEqual({
      id: baseRow.id,
      userId: 'user-1',
      brand: 'Nike',
      model: 'Dunk Low',
      colorway: 'Panda',
      targetSize: 10,
      targetSizeSystem: 'mens',
      priority: 'medium',
      notes: null,
      sku: 'SKU-1',
      catalogSource: 'kicksdb:stockx',
      catalogId: 'nike-dunk-low',
      catalogUrl: 'https://stockx.com/nike-dunk-low',
      nickname: 'Panda',
      releaseDate: '2020-03-01',
      description: 'Classic',
      imageUrl: 'https://images.example.com/dunk.png',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
      currentMarketPrice: null,
      pricedAt: null,
      priceRange: null,
    });
  });

  test('includes pricing fields when given', () => {
    const formatted = formatWishlistItem(baseRow, {
      currentMarketPrice: 180,
      pricedAt: '2026-01-03T00:00:00.000Z',
      priceRange: null,
    });

    expect(formatted.currentMarketPrice).toBe(180);
    expect(formatted.pricedAt).toBe('2026-01-03T00:00:00.000Z');
  });

  test('returns a null size when the grail has none', () => {
    expect(formatWishlistItem({ ...baseRow, targetSize: null }).targetSize).toBeNull();
    expect(formatWishlistItem({ ...baseRow, targetSize: '10.5' }).targetSize).toBe(10.5);
  });

  test('omits catalog URL when catalog linkage is missing', () => {
    const row = { ...baseRow, catalogSource: null, catalogId: null };
    const formatted = formatWishlistItem(row);
    expect(formatted.catalogUrl).toBeNull();
  });
});
