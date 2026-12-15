import type { GrailListCostPoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Line } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { RANGE_LINE_DASH } from '@/lib/pricing';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ChartViews } from './chart-views';
import { rangeBandSeries, withRange } from './range-band';
import { ValueOverTimeChart } from './value-over-time-chart';

/**
 * What buying every grail on the list would have cost, over time. A solid line shows the
 * confirmed total (grails with a size); dashed lines show the total with every grail without
 * a size in its cheapest or priciest size. Lines with nothing to add are not drawn.
 */
export function GrailListCostChart({ data }: { data: GrailListCostPoint[] }) {
  const { t } = useTranslation();
  const hasConfirmed = data.some((point) => point.confirmed !== null);
  const hasRange = data.some((point) => point.high !== point.low || point.confirmed !== point.low);
  const config = {
    range: { label: t('charts.grailListCost'), color: 'var(--chart-2)' },
  } satisfies ChartConfig;

  const chart = (
    <div className="space-y-3">
      <ValueOverTimeChart
        data={withRange(data)}
        config={config}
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
      </ValueOverTimeChart>
      {hasConfirmed && hasRange ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <LegendItem label={t('analytics.grailCost.confirmed')} />
          <LegendItem label={t('analytics.grailCost.rangeLegend')} dashed />
        </ul>
      ) : null}
    </div>
  );

  return (
    <ChartViews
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
      chart={chart}
    />
  );
}

function LegendItem({ label, dashed = false }: { label: string; dashed?: boolean }) {
  return (
    <li className="flex items-center gap-2">
      <svg width="20" height="6" aria-hidden="true">
        <line
          x1="0"
          x2="20"
          y1="3"
          y2="3"
          stroke="var(--chart-2)"
          strokeWidth={dashed ? 1.5 : 2}
          strokeDasharray={dashed ? RANGE_LINE_DASH : undefined}
        />
      </svg>
      {label}
    </li>
  );
}
