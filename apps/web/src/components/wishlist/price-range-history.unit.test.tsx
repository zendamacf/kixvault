import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { formatCurrency } from '@/lib/utils';
import { PriceRangeHistory } from './price-range-history';

afterEach(() => {
  cleanup();
});

describe('PriceRangeHistory', () => {
  test('shows the band chart by default and switches to the table', () => {
    render(
      <PriceRangeHistory
        history={[
          { snapshotDate: '2026-07-20', low: 180, high: 320 },
          { snapshotDate: '2026-07-13', low: 170, high: 300 },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'Price range across sizes over time' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));

    expect(screen.getByRole('columnheader', { name: 'Lowest' })).toBeTruthy();
    expect(screen.getByText(formatCurrency(180))).toBeTruthy();
    expect(screen.getByText(formatCurrency(320))).toBeTruthy();
    expect(screen.queryByRole('img', { name: 'Price range across sizes over time' })).toBeNull();
  });

  test('shows an empty state when no history exists', () => {
    render(<PriceRangeHistory history={[]} />);

    expect(screen.getByText(/Price range history will appear/)).toBeTruthy();
  });
});
