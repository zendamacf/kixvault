import { afterEach, describe, expect, test } from 'bun:test';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { ChartCard } from '@/components/ui/chart-card';
import { AuthenticityChart } from './authenticity-chart';
import { ConditionChart } from './condition-chart';
import { shortenLabel } from './count-bar-chart';
import { GrailListCostChart } from './grail-list-cost-chart';
import { LocationChart } from './location-chart';
import { MostWornList } from './most-worn-list';
import { attachEvents, PortfolioValueChart } from './portfolio-value-chart';
import { SizeChart } from './size-chart';
import { WearsChart } from './wears-chart';

afterEach(() => {
  cleanup();
});

describe('ChartCard', () => {
  test('shows the empty message instead of the chart', () => {
    render(
      <ChartCard
        title="Wears"
        description="desc"
        emptyMessage="Nothing yet."
        isEmpty
        footnote="note"
      >
        <p>chart</p>
      </ChartCard>,
    );

    expect(screen.getByRole('heading', { name: 'Wears' })).toBeTruthy();
    expect(screen.getByText('Nothing yet.')).toBeTruthy();
    expect(screen.queryByText('chart')).toBeNull();
    expect(screen.queryByText('note')).toBeNull();
  });

  test('shows the chart and footnote when there is data', () => {
    render(
      <ChartCard
        title="Wears"
        description="desc"
        emptyMessage="Nothing yet."
        isEmpty={false}
        footnote="note"
      >
        <p>chart</p>
      </ChartCard>,
    );

    expect(screen.getByText('chart')).toBeTruthy();
    expect(screen.getByText('note')).toBeTruthy();
    expect(screen.queryByText('Nothing yet.')).toBeNull();
  });
});

describe('value over time charts', () => {
  test('renders the grail list cost chart with its label and no legend', () => {
    render(
      <GrailListCostChart
        data={[
          { date: '2026-07-01', confirmed: 190, low: 300, high: 420 },
          { date: '2026-07-08', confirmed: 195, low: 320, high: 450 },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'Grail list cost over time' })).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
  });

  test('puts the grail numbers in a table under the chart', () => {
    render(
      <GrailListCostChart
        data={[
          { date: '2026-07-01', confirmed: 190, low: 300, high: 420 },
          { date: '2026-07-08', confirmed: null, low: 320, high: 450 },
        ]}
      />,
    );

    expect(screen.queryByRole('table')).toBeNull();
    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));
    expect(screen.queryByRole('img', { name: 'Grail list cost over time' })).toBeNull();

    const table = screen.getByRole('table', { name: 'Grail list cost over time' });
    expect(within(table).getAllByRole('row')).toHaveLength(3);
    expect(within(table).getByText('$190')).toBeTruthy();
  });

  test('renders the collection value chart with its label', () => {
    render(<PortfolioValueChart data={[{ date: '2026-07-01', value: 300, pairs: 2 }]} />);

    expect(screen.getByRole('img', { name: 'Collection market value over time' })).toBeTruthy();
  });

  test('switches the collection value chart to a table and back', () => {
    render(
      <PortfolioValueChart
        data={[
          { date: '2026-07-01', value: 300, pairs: 1 },
          { date: '2026-07-08', value: 700, pairs: 2 },
        ]}
        events={[
          { date: '2026-07-08', type: 'added', pairs: [{ model: 'Air Max 1', colorway: 'Red' }] },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));
    expect(screen.getByRole('table', { name: 'Collection market value over time' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Chart' }));
    expect(screen.getByRole('img', { name: 'Collection market value over time' })).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  test('lists the pairs added and removed in the table', () => {
    render(
      <PortfolioValueChart
        data={[
          { date: '2026-07-01', value: 300, pairs: 1 },
          { date: '2026-07-08', value: 700, pairs: 2 },
          { date: '2026-07-15', value: 400, pairs: 1 },
        ]}
        events={[
          { date: '2026-07-08', type: 'added', pairs: [{ model: 'Air Max 1', colorway: 'Red' }] },
          { date: '2026-07-15', type: 'removed', pairs: [{ model: 'Dunk Low', colorway: null }] },
        ]}
      />,
    );

    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));
    const table = within(screen.getByRole('table'));
    expect(table.getByText('Added to collection: Air Max 1 (Red)')).toBeTruthy();
    expect(table.getByText('Left collection: Dunk Low')).toBeTruthy();
  });

  test('puts the toggle in the card header, beside the title', () => {
    render(
      <ChartCard title="Value" description="desc" emptyMessage="Nothing." isEmpty={false}>
        <PortfolioValueChart data={[{ date: '2026-07-01', value: 300, pairs: 2 }]} />
      </ChartCard>,
    );

    const header = screen.getByRole('heading', { name: 'Value' }).parentElement?.parentElement;
    expect(header).toBeTruthy();
    expect(
      within(header as HTMLElement).getByRole('radiogroup', {
        name: 'Collection market value over time: chart or table',
      }),
    ).toBeTruthy();
  });
});

describe('ConditionChart', () => {
  test('lists each condition with its count', () => {
    render(
      <ConditionChart
        data={[
          { condition: 'deadstock', count: 3 },
          { condition: 'lightly_worn', count: 1 },
        ]}
      />,
    );

    expect(screen.getByText('Deadstock')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('Lightly worn')).toBeTruthy();
  });
});

describe('SegmentedBar legend', () => {
  test('lists conditions best first, each with its count and share', () => {
    render(
      <ConditionChart
        data={[
          { condition: 'lightly_worn', count: 1 },
          { condition: 'deadstock', count: 3 },
        ]}
      />,
    );

    // Best condition first, whatever order the API sends.
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Deadstock3' + '75%',
      'Lightly worn1' + '25%',
    ]);
  });
});

describe('MostWornList', () => {
  test('ranks entries and pluralises wears', () => {
    render(
      <MostWornList
        entries={[
          { sneakerId: 'a', name: 'Chicago', count: 4 },
          { sneakerId: 'b', name: 'Mamba Fury', count: 1 },
        ]}
      />,
    );

    expect(screen.getByText('Chicago')).toBeTruthy();
    expect(screen.getByText('4 wears')).toBeTruthy();
    expect(screen.getByText('1 wear')).toBeTruthy();
  });
});

describe('SizeChart', () => {
  test('lists each size with its system and count, and groups the rest', () => {
    render(
      <SizeChart
        data={[
          { size: '10', sizeSystem: 'mens', count: 3 },
          { size: '8', sizeSystem: 'womens', count: 2 },
          { size: null, sizeSystem: null, count: 1 },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'Pairs per size' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));
    const table = within(screen.getByRole('table', { name: 'Pairs per size' }));
    expect(table.getByText('10')).toBeTruthy();
    expect(table.getByText('8W')).toBeTruthy();
    expect(table.getByText('Other sizes')).toBeTruthy();
  });
});

describe('shortenLabel', () => {
  test('keeps labels that fit and cuts long labels and long words', () => {
    expect(shortenLabel('New Balance')).toBe('New Balance');
    expect(shortenLabel('Storage unit on 5th Street')).toBe('Storage unit on 5th Str…');
    expect(shortenLabel('Supercalifragilistic')).toBe('Supercalifrag…');
  });
});

describe('LocationChart', () => {
  test('lists each location, the grouped ones and pairs without one', () => {
    const longName = 'Storage unit on 5th Street, third shelf';
    render(
      <LocationChart
        data={[
          { type: 'location', name: longName, count: 4 },
          { type: 'other', name: null, count: 3 },
          { type: 'none', name: null, count: 2 },
        ]}
      />,
    );

    expect(screen.getByRole('img', { name: 'Pairs per location' })).toBeTruthy();

    fireEvent.click(screen.getByRole('radio', { name: 'Table' }));
    const table = within(screen.getByRole('table', { name: 'Pairs per location' }));
    expect(table.getByText(longName)).toBeTruthy();
    expect(table.getByText('Other locations')).toBeTruthy();
    expect(table.getByText('No location')).toBeTruthy();
  });
});

describe('AuthenticityChart', () => {
  test('lists authentic pairs and reps with their counts', () => {
    render(<AuthenticityChart data={{ authentic: 5, replica: 2 }} />);

    expect(screen.getByRole('img', { name: 'Pairs that are authentic or reps' })).toBeTruthy();
    expect(screen.getByText('Authentic')).toBeTruthy();
    expect(screen.getByText('5')).toBeTruthy();
    expect(screen.getByText('Reps')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  test('leaves out a group with no pairs', () => {
    render(<AuthenticityChart data={{ authentic: 0, replica: 2 }} />);

    expect(screen.queryByText('Authentic')).toBeNull();
    expect(screen.getByText('Reps')).toBeTruthy();
  });

  test('attaches events to the chart point on their date', () => {
    const data = [
      { date: '2026-07-01', value: 100, pairs: 1 },
      { date: '2026-07-05', value: 300, pairs: 2 },
    ];
    const points = attachEvents(data, [
      { date: '2026-07-05', type: 'added', pairs: [{ model: 'Zoom', colorway: 'Bred' }] },
      { date: '2026-07-05', type: 'removed', pairs: [{ model: 'Air Max', colorway: null }] },
      { date: '2026-07-09', type: 'removed', pairs: [{ model: 'Late', colorway: null }] },
    ]);

    expect(points[0]?.added).toEqual([]);
    expect(points[1]?.added).toEqual([{ model: 'Zoom', colorway: 'Bred' }]);
    expect(points[1]?.removed).toEqual([{ model: 'Air Max', colorway: null }]);
  });
});

describe('WearsChart', () => {
  const months = (counts: number[]) =>
    counts.map((count, index) => ({ month: `2026-${String(index + 1).padStart(2, '0')}`, count }));

  test('shows the total instead of a chart when wears fall in fewer than three months', () => {
    render(<WearsChart data={months([0, 0, 1, 0, 2, 0])} />);

    expect(screen.getByText('3')).toBeTruthy();
    expect(screen.getByText('wears logged')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  test('shows the chart, with its table toggle, once wears span three months', () => {
    render(<WearsChart data={months([1, 0, 2, 0, 1, 0])} />);

    expect(screen.getByRole('img', { name: 'Wears per month' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Table' })).toBeTruthy();
  });
});
