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
    marketValue: { end: 1250, heldChange: -40, addedValue: 300, retiredValue: null },
    wears: 9,
    pairsWorn: 2,
    added: [pair(ID_A, 'Nike Dunk Low')],
    retired: [],
    mostWorn: [
      { ...pair(ID_A, 'Nike Dunk Low'), count: 6 },
      { ...pair(ID_B, 'Adidas Samba', false), count: 3 },
    ],
  },
};

describe('MonthlySummaryView', () => {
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

  test('links back to the collection and shows the value of the added pairs', () => {
    render(<MonthlySummaryView data={data} />);

    expect(screen.getByRole('link', { name: 'Back to collection' }).getAttribute('href')).toBe('/');
    expect(screen.getByText('Worth $300 at the end of the month.')).toBeTruthy();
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
