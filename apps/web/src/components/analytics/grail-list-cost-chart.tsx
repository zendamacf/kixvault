import type { GrailListCostPoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Line, ReferenceDot } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ChartViews } from './chart-views';
import { rangeBandSeries, withRange } from './range-band';
import { toTime, ValueOverTimeChart } from './value-over-time-chart';

/** A line's name, set just above its last point and ending at it, so no legend is needed. */
function EndLabel({
  viewBox,
  text,
}: {
  viewBox?: { x?: number; y?: number; width?: number };
  text: string;
}) {
  return (
    <text
      x={(viewBox?.x ?? 0) + (viewBox?.width ?? 0) / 2}
      y={(viewBox?.y ?? 0) - 6}
      textAnchor="end"
      fontSize={12}
      fill="var(--muted-foreground)"
    >
      {text}
    </text>
  );
}

/**
 * What buying every grail on the list would have cost, over time. A solid line shows the
 * confirmed total (grails with a size); a band shows the total with every grail without a size
 * in its cheapest or priciest size. Lines with nothing to add are not drawn, and each line is
 * named at its last point.
 */
export function GrailListCostChart({ data }: { data: GrailListCostPoint[] }) {
  const { t } = useTranslation();
  const confirmedPoints = data.flatMap((point) =>
    point.confirmed === null ? [] : [{ date: point.date, value: point.confirmed }],
  );
  const hasConfirmed = confirmedPoints.length > 0;
  const hasRange = data.some((point) => point.high !== point.low || point.confirmed !== point.low);
  const config = {
    range: { label: t('charts.grailListCost'), color: 'var(--chart-2)' },
  } satisfies ChartConfig;

  // With only one line there is nothing to tell apart, so the names appear only with both.
  const last = data.at(-1);
  const lastConfirmed = confirmedPoints.at(-1);
  const endLabels =
    hasRange && last && lastConfirmed
      ? [
          { key: 'confirmed', ...lastConfirmed, text: t('analytics.grailCost.confirmed') },
          { key: 'range', date: last.date, value: last.high, text: t('analytics.grailCost.range') },
        ]
      : [];

  const chart = (
    <ValueOverTimeChart
      data={withRange(data)}
      config={config}
      yMax={Math.max(...data.map((point) => point.high))}
      ariaLabel={t('charts.grailListCostOverTime')}
      tooltipRows={(point) => [
        ...(point.confirmed !== null
          ? [
              {
                label: t('analytics.grailCost.confirmed'),
                value: formatCurrency(point.confirmed),
              },
            ]
          : []),
        ...(hasRange
          ? [
              {
                label: t('analytics.grailCost.range'),
                value: t('wishlist.card.priceRange', {
                  low: formatCurrency(point.low),
                  high: formatCurrency(point.high),
                }),
              },
            ]
          : []),
      ]}
    >
      {rangeBandSeries({ visible: hasRange })}
      {hasConfirmed ? (
        <Line
          dataKey="confirmed"
          type="monotone"
          stroke="var(--color-range)"
          strokeWidth={2}
          dot={false}
          tooltipType="none"
          isAnimationActive={false}
        />
      ) : null}
      {endLabels.map(({ key, date, value, text }) => (
        <ReferenceDot
          key={key}
          x={toTime(date)}
          y={value}
          r={3}
          fill="var(--chart-2)"
          stroke="var(--card)"
          strokeWidth={2}
          label={<EndLabel text={text} />}
        />
      ))}
    </ValueOverTimeChart>
  );

  return (
    <ChartViews
      chart={chart}
      caption={t('charts.grailListCostOverTime')}
      columns={[
        t('charts.date'),
        ...(hasConfirmed ? [t('analytics.grailCost.confirmed')] : []),
        ...(hasRange ? [t('analytics.grailCost.range')] : []),
      ]}
      rows={data.map((point) => [
        formatDate(point.date),
        ...(hasConfirmed
          ? [point.confirmed === null ? t('common.emptyValue') : formatCurrency(point.confirmed)]
          : []),
        ...(hasRange
          ? [
              t('wishlist.card.priceRange', {
                low: formatCurrency(point.low),
                high: formatCurrency(point.high),
              }),
            ]
          : []),
      ])}
    />
  );
}
