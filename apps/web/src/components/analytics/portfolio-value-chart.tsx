import type { PortfolioEvent, PortfolioEventPair, PortfolioValuePoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Area, ReferenceDot } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { ChartViews } from './chart-views';
import { toTime, ValueOverTimeChart } from './value-over-time-chart';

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
 * Pairs that joined or left on a date: a green plus for added and a gray minus for removed, then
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
          sign === 'added' ? 'text-gain' : 'text-muted-foreground',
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
  return (['added', 'removed'] as const)
    .filter((sign) => point[sign].length > 0)
    .map((sign) => `${labels[sign]}: ${countPairs(point[sign]).map(name).join(', ')}`)
    .join('; ');
}

/** Which of the two markers a point needs: one for pairs added, one for pairs removed, or both. */
function changeSigns(point: ChartPoint) {
  return (['added', 'removed'] as const).filter((sign) => point[sign].length > 0);
}

const DOT_RADIUS = 7;

/**
 * A dot on the value line where pairs joined or left: green with a plus for added, gray with a
 * minus for removed (a pair can leave by sale, which is not a loss), side by side when a date has
 * both. The sign inside tells them apart for readers who cannot see the colors.
 */
function EventDot({
  cx,
  cy,
  signs,
}: {
  cx?: number;
  cy?: number;
  signs: Array<'added' | 'removed'>;
}) {
  if (cx === undefined || cy === undefined) return null;
  const step = DOT_RADIUS * 2 + 2;
  const first = cx - ((signs.length - 1) * step) / 2;

  return (
    <g>
      {signs.map((sign, index) => {
        const x = first + index * step;
        return (
          <g key={sign}>
            <circle
              cx={x}
              cy={cy}
              r={DOT_RADIUS}
              fill={sign === 'added' ? 'var(--gain)' : 'var(--muted-foreground)'}
              stroke="var(--card)"
              strokeWidth={2}
            />
            <text
              x={x}
              y={cy}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={11}
              fontWeight={700}
              fill="var(--card)"
            >
              {sign === 'added' ? '+' : '−'}
            </text>
          </g>
        );
      })}
    </g>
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
  const markers = points.filter((point) => changeSigns(point).length > 0);

  const chart = (
    <ValueOverTimeChart
      data={points}
      config={config}
      yMax={Math.max(...points.map((point) => point.value))}
      ariaLabel={t('charts.valueOverTime')}
      tooltipRows={(point) => [
        { label: t('charts.marketValue'), value: formatCurrency(point.value) },
        { label: t('charts.pairsOwned'), value: String(point.pairs) },
      ]}
      tooltipExtra={(point) =>
        changeSigns(point).length > 0 ? (
          <>
            <EventList label={t('charts.pairsAdded')} pairs={point.added} sign="added" />
            <EventList label={t('charts.pairsRemoved')} pairs={point.removed} sign="removed" />
          </>
        ) : null
      }
    >
      <Area
        dataKey="value"
        type="monotone"
        stroke="var(--color-value)"
        fill="var(--color-value)"
        fillOpacity={0.15}
        strokeWidth={2}
        isAnimationActive={false}
      />
      {markers.map((point) => (
        <ReferenceDot
          key={point.date}
          x={toTime(point.date)}
          y={point.value}
          r={DOT_RADIUS}
          ifOverflow="visible"
          shape={<EventDot signs={changeSigns(point)} />}
        />
      ))}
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
