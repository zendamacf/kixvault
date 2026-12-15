import type { PortfolioEvent, PortfolioEventPair, PortfolioValuePoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Area, ReferenceLine } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { cn, formatCurrency } from '@/lib/utils';
import { ValueOverTimeChart } from './value-over-time-chart';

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

  return (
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
      {markers.flatMap((point) => [
        point.removed.length > 0 ? (
          <ReferenceLine
            key={`${point.date}:removed`}
            x={point.date}
            stroke={REMOVED_COLOR}
            strokeDasharray="4 4"
            strokeDashoffset={4}
            ifOverflow="hidden"
          />
        ) : null,
        point.added.length > 0 ? (
          <ReferenceLine
            key={`${point.date}:added`}
            x={point.date}
            stroke={ADDED_COLOR}
            strokeDasharray="4 4"
            strokeOpacity={0.8}
            ifOverflow="hidden"
          />
        ) : null,
      ])}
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
}
