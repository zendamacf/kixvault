import { afterEach, describe, expect, test } from 'bun:test';
import type { Analytics } from '@kixvault/shared';
import { cleanup, render, screen } from '@testing-library/react';
import { KpiRow } from './kpi-row';

afterEach(() => {
  cleanup();
});

const analytics = {
  portfolioValue: [
    { date: '2026-11-01', value: 3000, pairs: 3 },
    { date: '2026-12-10', value: 3300, pairs: 4 },
  ],
  portfolioEvents: [
    { date: '2026-11-20', type: 'added', pairs: [{}, {}] },
    { date: '2026-12-05', type: 'removed', pairs: [{}] },
  ],
  brands: [
    { label: 'Nike', count: 3 },
    { label: 'Jordan', count: 2 },
  ],
  totalPairs: 5,
  trackedPairs: 4,
  wearsByMonth: [
    { month: '2026-11', count: 6 },
    { month: '2026-12', count: 2 },
  ],
  costPerWear: {
    average: 42.5,
    best: [{ sneakerId: 'a', name: 'Bred 4', wearCount: 8, purchasePrice: 120, costPerWear: 15 }],
    worst: [],
  },
} as unknown as Analytics;

describe('KpiRow', () => {
  test('leads with the current value and how it moved over 30 days', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText('$3,300').className).toContain('text-5xl');
    expect(screen.getByText(/\+\$300/)).toBeTruthy();
  });

  test('does not color the move as a gain or loss, and says which pairs came and went', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText(/\+\$300/).className).not.toContain('text-gain');
    expect(screen.getByText('2 pairs added, 1 pair left')).toBeTruthy();
  });

  test('shows pairs, this month’s wears with last month, and the average cost per wear', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('4 with market prices')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
    expect(screen.getByText('6 last month')).toBeTruthy();
    expect(screen.getByText('$42.50')).toBeTruthy();
  });

  test('says the value covers catalog prices only when some pairs are not tracked', () => {
    const { rerender } = render(<KpiRow analytics={analytics} />);

    expect(
      screen.getByText(
        'Catalog prices for 4 of 5 pairs. Values you entered yourself are not included.',
      ),
    ).toBeTruthy();

    rerender(<KpiRow analytics={{ ...analytics, trackedPairs: 5 }} />);

    expect(screen.queryByText(/^Catalog prices for/)).toBeNull();
  });

  test('names the pair with the lowest cost per wear', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText('Best value: Bred 4, $15.00 a wear')).toBeTruthy();
  });

  test('leaves out the best value line when no pair has one', () => {
    render(
      <KpiRow analytics={{ ...analytics, costPerWear: { average: 42.5, best: [], worst: [] } }} />,
    );

    expect(screen.queryByText(/^Best value:/)).toBeNull();
  });

  test('labels the wears bars with month initials', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText('N')).toBeTruthy();
    expect(screen.getByText('D')).toBeTruthy();
  });

  test('names the brand with the most pairs next to the brand mix', () => {
    render(<KpiRow analytics={analytics} />);

    expect(screen.getByText('Most pairs: Nike (3)')).toBeTruthy();
  });

  test('leaves out the brand line when there are no brands', () => {
    render(<KpiRow analytics={{ ...analytics, brands: [] }} />);

    expect(screen.queryByText(/^Most pairs:/)).toBeNull();
  });

  test('shows dashes instead of numbers it does not have', () => {
    render(
      <KpiRow
        analytics={
          {
            ...analytics,
            portfolioValue: [],
            wearsByMonth: [],
            costPerWear: { average: null, best: [], worst: [] },
          } as unknown as Analytics
        }
      />,
    );

    expect(screen.getAllByText('—').length).toBeGreaterThanOrEqual(3);
  });
});
