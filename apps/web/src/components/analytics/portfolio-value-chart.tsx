import type { PortfolioEvent, PortfolioEventPair, PortfolioValuePoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Area, ReferenceLine } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { ChartViews } from './chart-views';
import { toTime, ValueOverTimeChart } from './value-over-time-chart';

// Neutral colors, so the markers stand apart from the value line in every colorway.
const ADDED_COLOR = 'var(--foreground)';
const REMOVED_COLOR = 'var(--muted-foreground)';

type ChartPoint = PortfolioValuePoint & {
  added: PortfolioEventPair[];
  removed: PortfolioEventPair[];
};

/** Attaches each event to the chart point on its date. The API adds a point for every event. */
export function attachEvents(data: PortfolioValuePoint[], events: PortfolioEvent[]): ChartPoint[] {
  const points: ChartPoint[] = data.map((point) => ({ ...point, added: [], removed: [] }));

  for (const event of events) {
    const point = points.find((candidate) => candidate.date === event.date);
    if (point) point[event.type].push(...event.pairs);
  }

  return points;
}

/** Groups identical pairs, so two of the same shoe show once with a count. */
function countPairs(pairs: PortfolioEventPair[]): Array<[PortfolioEventPair, number]> {
  const counts = new Map<string, [PortfolioEventPair, number]>();
  for (const pair of pairs) {
    const key = `${pair.model}\n${pair.colorway ?? ''}`;
    counts.set(key, [pair, (counts.get(key)?.[1] ?? 0) + 1]);
  }
  return [...counts.values()];
}

/**
 * Pairs that joined or left on a date: a green plus for added and a red minus for removed, then
 * the model with its colorway beneath, since a colorway alone (like "Bred") fits many models.
 * The words are for screen readers, since the signs carry the meaning on screen.
 */
function EventList({
  label,
  pairs,
  sign,
}: {
  label: string;
  pairs: PortfolioEventPair[];
  sign: 'added' | 'removed';
}) {
  return countPairs(pairs).map(([pair, count]) => (
    <span key={`${pair.model}:${pair.colorway}`} className="flex items-baseline gap-2">
      <span
        aria-hidden="true"
        className={cn(
          'w-4 text-center text-base font-bold leading-none',
          sign === 'added' ? 'text-gain' : 'text-loss',
        )}
      >
        {sign === 'added' ? '+' : '−'}
      </span>
      <span className="sr-only">{label}:</span>
      <span className="grid">
        <span className="font-medium">{count > 1 ? `${pair.model} ×${count}` : pair.model}</span>
        {pair.colorway ? (
          <span className="text-xs text-muted-foreground">{pair.colorway}</span>
        ) : null}
      </span>
    </span>
  ));
}

/** The pairs added or removed on a date as a sentence, for the table view. */
function describeChanges(point: ChartPoint, labels: { added: string; removed: string }) {
  const name = ([pair, count]: [PortfolioEventPair, number]) =>
    `${pair.colorway ? `${pair.model} (${pair.colorway})` : pair.model}${count > 1 ? ` ×${count}` : ''}`;
  return [
    point.added.length > 0
      ? `${labels.added}: ${countPairs(point.added).map(name).join(', ')}`
      : '',
    point.removed.length > 0
      ? `${labels.removed}: ${countPairs(point.removed).map(name).join(', ')}`
      : '',
  ]
    .filter(Boolean)
    .join('; ');
}

/**
 * The signs at the top of a marker line, in the same green and red as the tooltip: a plus for
 * pairs added, a minus for pairs removed, both when a date has each.
 */
function MarkerSigns({
  viewBox,
  added,
  removed,
}: {
  viewBox?: { x?: number; y?: number };
  added: boolean;
  removed: boolean;
}) {
  return (
    <text
      x={viewBox?.x}
      y={(viewBox?.y ?? 0) - 6}
      textAnchor="middle"
      fontSize={14}
      fontWeight={700}
    >
      {added ? <tspan fill="var(--gain)">+</tspan> : null}
      {removed ? <tspan fill="var(--loss)">−</tspan> : null}
    </text>
  );
}

/** Total market value of the collection over time, with markers where pairs came or went. */
export function PortfolioValueChart({
  data,
  events = [],
}: {
  data: PortfolioValuePoint[];
  events?: PortfolioEvent[];
}) {
  const { t } = useTranslation();
  const config = {
    value: { label: t('charts.marketValue'), color: 'var(--chart-1)' },
  } satisfies ChartConfig;
  const points = attachEvents(data, events);
  const markers = points.filter((point) => point.added.length > 0 || point.removed.length > 0);

  const chart = (
    <ValueOverTimeChart
      data={points}
      config={config}
      ariaLabel={t('charts.valueOverTime')}
      tooltipRows={(point) => [
        { label: t('charts.marketValue'), value: formatCurrency(point.value) },
        { label: t('charts.pairsOwned'), value: String(point.pairs) },
      ]}
      tooltipExtra={(point) =>
        point.added.length > 0 || point.removed.length > 0 ? (
          <>
            <EventList label={t('charts.pairsAdded')} pairs={point.added} sign="added" />
            <EventList label={t('charts.pairsRemoved')} pairs={point.removed} sign="removed" />
          </>
        ) : null
      }
    >
      {markers.map((point) => (
        <ReferenceLine
          key={point.date}
          x={toTime(point.date)}
          stroke={point.added.length > 0 ? ADDED_COLOR : REMOVED_COLOR}
          strokeDasharray={point.added.length > 0 ? '4 4' : '1 4'}
          strokeLinecap="round"
          strokeOpacity={0.8}
          ifOverflow="hidden"
          label={<MarkerSigns added={point.added.length > 0} removed={point.removed.length > 0} />}
        />
      ))}
      <Area
        dataKey="value"
        type="monotone"
        stroke="var(--color-value)"
        fill="var(--color-value)"
        fillOpacity={0.15}
        strokeWidth={2}
        isAnimationActive={false}
      />
    </ValueOverTimeChart>
  );

  return (
    <ChartViews
      chart={chart}
      caption={t('charts.valueOverTime')}
      columns={[
        t('charts.date'),
        t('charts.marketValue'),
        t('charts.pairsOwned'),
        t('charts.changes'),
      ]}
      textColumns={[3]}
      rows={points.map((point) => [
        formatDate(point.date),
        formatCurrency(point.value),
        String(point.pairs),
        describeChanges(point, {
          added: t('charts.pairsAdded'),
          removed: t('charts.pairsRemoved'),
        }),
      ])}
    />
  );
}
