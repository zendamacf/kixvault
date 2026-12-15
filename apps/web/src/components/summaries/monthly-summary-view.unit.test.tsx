import { afterEach, describe, expect, mock, test } from 'bun:test';
import type { MonthlySummaryResponse } from '@kixvault/shared';
import { cleanup, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';

const MockLink = ({
  to,
  params,
  search: _search,
  ...props
}: ComponentProps<'a'> & {
  to: string;
  params?: Record<string, string>;
  search?: unknown;
}) => (
  <a
    href={to.replace('$sneakerId', params?.sneakerId ?? '').replace('$month', params?.month ?? '')}
    {...props}
  />
);

mock.module('@tanstack/react-router', () => ({
  Link: MockLink,
}));

const MockBackLink = ({ to, ...props }: ComponentProps<'a'> & { to: string }) => (
  <a href={to} {...props} />
);

mock.module('@/components/layout/back-link', () => ({ BackLink: MockBackLink }));

const { MonthlySummaryView } = await import('./monthly-summary-view');

afterEach(() => {
  cleanup();
});

const ID_A = '00000000-0000-4000-8000-00000000000a';
const ID_B = '00000000-0000-4000-8000-00000000000b';

function pair(sneakerId: string, label: string, available = true) {
  return { sneakerId, label, imageUrl: null, available };
}

const data: MonthlySummaryResponse = {
  month: '2026-11',
  previousMonth: '2026-08',
  nextMonth: null,
  summary: {
    marketValue: {
      start: 990,
      end: 1250,
      heldChange: -40,
      heldChangeFraction: -0.04,
      addedValue: 300,
      retiredValue: null,
      retiredStartValue: null,
    },
    wears: 9,
    pairsWorn: 2,
    pairsInVault: 12,
    previousWears: 4,
    dailyWears: Array.from({ length: 30 }, (_, index) => (index < 9 ? 1 : 0)),
    added: [pair(ID_A, 'Nike Dunk Low')],
    retired: [],
    mostWorn: [
      { ...pair(ID_A, 'Nike Dunk Low'), count: 6 },
      { ...pair(ID_B, 'Adidas Samba', false), count: 3 },
    ],
  },
};

describe('MonthlySummaryView', () => {
  test('counts the headline value and the price change up, then settles on the real figures', async () => {
    const original = window.matchMedia;

    window.matchMedia = ((query: string) => ({
      matches: query.includes('no-preference'),
    })) as unknown as typeof window.matchMedia;

    try {
      render(<MonthlySummaryView data={data} />);

      // Starts from zero, then lands on the saved values.
      expect(screen.getAllByText('$0')).toHaveLength(2);
      expect(await screen.findByText('$1,250')).toBeTruthy();
      expect(await screen.findByText('-$40')).toBeTruthy();
    } finally {
      window.matchMedia = original;
    }
  });

  test('keeps a dash, not a zero, for a price change it does not have', () => {
    const noChange = {
      ...data,
      summary: { ...data.summary, marketValue: { ...data.summary.marketValue, heldChange: null } },
    } as MonthlySummaryResponse;

    render(<MonthlySummaryView data={noChange} />);

    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  test('shows the month, its figures and a link to the nearest earlier month', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByRole('heading', { level: 1, name: 'November 2026' })).toBeTruthy();
    expect(screen.getByText('$1,250', { selector: 'p' })).toBeTruthy();
    expect(screen.getAllByText('-$40')[0]?.className).toContain('text-loss');

    const nav = screen.getByRole('navigation', { name: 'Other months' });
    const previous = within(nav).getByRole('link', { name: 'Previous month, August 2026' });
    expect(previous.getAttribute('href')).toBe('/summaries/2026-08');
    expect(within(nav).queryByRole('link', { name: /Next month/ })).toBeNull();
  });

  test('lists the most worn pairs and does not link deleted pairs', () => {
    render(<MonthlySummaryView data={data} />);

    const list = screen
      .getByRole('heading', { name: 'Most worn' })
      .closest('section') as HTMLElement;
    expect(within(list).getByText('6 wears')).toBeTruthy();
    expect(
      within(list)
        .getByRole('link', { name: /Nike Dunk Low/ })
        .getAttribute('href'),
    ).toBe(`/sneakers/${ID_A}`);
    expect(within(list).queryByRole('link', { name: /Adidas Samba/ })).toBeNull();
    expect(within(list).getByText(/Adidas Samba/)).toBeTruthy();
  });

  test('links back to the collection', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByRole('link', { name: 'Back to collection' }).getAttribute('href')).toBe('/');
  });

  test('adds context to the tiles', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByText('-4% on pairs you had all month')).toBeTruthy();
    expect(screen.getByText('4 last month')).toBeTruthy();
    expect(screen.getByText('of 12 pairs')).toBeTruthy();
  });

  test('walks from the start value to the end value', () => {
    render(<MonthlySummaryView data={data} />);

    const bridge = screen.getByRole('heading', { name: 'How value moved' }).closest('section');
    const rows = within(bridge as HTMLElement)
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent]);
    expect(rows).toEqual([
      ['Start of month', '$990'],
      ['Price change', '-$40'],
      ['Pairs added', '+$300'],
      ['End of month', '$1,250'],
    ]);
  });

  test('charts wears by day', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByRole('heading', { name: 'Wears by day' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Wears per day' })).toBeTruthy();
  });

  test('leaves out the bridge and the daily chart for a summary saved before they existed', () => {
    render(
      <MonthlySummaryView
        data={{
          ...data,
          summary: { ...data.summary, dailyWears: [], pairsInVault: 0, previousWears: null },
        }}
      />,
    );

    expect(screen.queryByRole('heading', { name: 'How value moved' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Wears by day' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Most worn' })).toBeTruthy();
  });

  test('shows the added pairs and hides the empty retired section', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByRole('heading', { name: '1 pair added' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: /retired/ })).toBeNull();
  });

  test('says when no wears were logged', () => {
    render(
      <MonthlySummaryView
        data={{ ...data, summary: { ...data.summary, wears: 0, pairsWorn: 0, mostWorn: [] } }}
      />,
    );

    expect(screen.getByText('No wears logged this month.')).toBeTruthy();
  });
});
