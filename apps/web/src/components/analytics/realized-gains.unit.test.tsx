import { afterEach, describe, expect, mock, test } from 'bun:test';
import type { RealizedSummary } from '@kixvault/shared';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { RealizedGains } from './realized-gains';

afterEach(() => {
  cleanup();
});

const MockLink = ({ children, className }: { children: ReactNode; className?: string }) => (
  <a href="/sneakers/test-id" className={className}>
    {children}
  </a>
);

mock.module('@tanstack/react-router', () => ({
  Link: MockLink,
}));

const realized: RealizedSummary = {
  totalGainLoss: 20,
  soldCount: 2,
  sales: [
    {
      sneakerId: 'b',
      name: 'Jordan 1',
      departedOn: '2025-05-01',
      salePrice: 150,
      purchasePrice: 200,
      gainLoss: -50,
    },
    {
      sneakerId: 'a',
      name: 'Dunk',
      departedOn: '2025-03-01',
      salePrice: 250,
      purchasePrice: 180,
      gainLoss: 70,
    },
  ],
};

describe('RealizedGains', () => {
  test('shows the total in the gain color and one row per sale', () => {
    render(<RealizedGains realized={realized} />);

    expect(screen.getByText('+$20').className).toContain('text-gain');
    expect(screen.getByText('from 2 sold pairs with a purchase price')).toBeTruthy();
    expect(screen.getByText('+$70').className).toContain('text-gain');
    expect(screen.getByText('-$50').className).toContain('text-loss');
    expect(screen.getByText('Sold May 1, 2025 for $150, paid $200')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });

  test('shows a net loss in the loss color', () => {
    render(<RealizedGains realized={{ ...realized, totalGainLoss: -35 }} />);

    expect(screen.getByText('-$35').className).toContain('text-loss');
  });

  test('lists a sale with no purchase price but explains it has no gain', () => {
    render(
      <RealizedGains
        realized={{
          totalGainLoss: null,
          soldCount: 1,
          sales: [
            {
              sneakerId: 'a',
              name: 'Dunk',
              departedOn: '2025-03-01',
              salePrice: 250,
              purchasePrice: null,
              gainLoss: null,
            },
          ],
        }}
      />,
    );

    // With no gain to show, the sale total is the figure, and the missing price is a link to fix.
    expect(screen.getByText('$250').className).toContain('text-4xl');
    expect(screen.getByText('Sold 1 pair for')).toBeTruthy();
    expect(screen.getByText('Sold Mar 1, 2025 for $250')).toBeTruthy();
    expect(screen.getByText(/has no purchase price/)).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Add purchase price' })).toBeTruthy();
  });
});
