import { afterEach, describe, expect, mock, test } from 'bun:test';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { WishlistItem } from '@/lib/queries';
import { formatCurrency } from '@/lib/utils';
import { WishlistCard } from './wishlist-card';

afterEach(() => {
  cleanup();
});

const MockLink = ({ children, className }: { children: ReactNode; className?: string }) => (
  <a href="/grails/test-id" className={className}>
    {children}
  </a>
);

mock.module('@tanstack/react-router', () => ({
  Link: MockLink,
}));

const baseItem: WishlistItem = {
  id: '11111111-1111-4111-8111-111111111111',
  userId: 'user-1',
  brand: 'Nike',
  model: 'Dunk Low',
  colorway: 'Panda',
  targetSize: null,
  targetSizeSystem: 'mens',
  priority: 'high',
  notes: 'Need these',
  sku: null,
  catalogSource: null,
  catalogId: null,
  catalogUrl: null,
  nickname: null,
  releaseDate: null,
  description: null,
  imageUrl: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  currentMarketPrice: null,
  pricedAt: null,
  priceRange: null,
};

describe('WishlistCard', () => {
  test('renders grail details and priority', () => {
    render(<WishlistCard item={baseItem} />);

    expect(screen.getByRole('heading').textContent).toBe('Nike Dunk Low');
    expect(screen.getByText('High priority')).toBeTruthy();
    expect(screen.queryByText('Need these')).toBeNull();
  });

  test('shows the release date only for a pair that has not dropped', () => {
    const { rerender } = render(<WishlistCard item={{ ...baseItem, releaseDate: '2999-03-04' }} />);

    expect(screen.getByText(/^Releases /)).toBeTruthy();

    rerender(<WishlistCard item={{ ...baseItem, releaseDate: '2001-03-04' }} />);

    expect(screen.queryByText(/^Releases /)).toBeNull();
  });

  test('shows the market price for a grail with a size', () => {
    render(
      <WishlistCard
        item={{
          ...baseItem,
          targetSize: 10.5,
          currentMarketPrice: 250,
          pricedAt: '2026-01-02T00:00:00.000Z',
        }}
      />,
    );

    expect(screen.getByText(formatCurrency(250))).toBeTruthy();
    expect(screen.getByText('Size 10.5')).toBeTruthy();
  });

  test('shows only the size while a sized grail has no price yet', () => {
    render(<WishlistCard item={{ ...baseItem, targetSize: 9 }} />);

    expect(screen.getByText('Size 9')).toBeTruthy();
    expect(screen.queryByText(formatCurrency(0))).toBeNull();
  });

  test('shows the price range across sizes for a grail with no size', () => {
    render(<WishlistCard item={{ ...baseItem, priceRange: { low: 180, high: 320 } }} />);

    expect(screen.getByText(`${formatCurrency(180)} – ${formatCurrency(320)}`)).toBeTruthy();
  });
});
