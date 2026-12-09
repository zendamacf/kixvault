import type { GrailListCostPoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Area, Line } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { RANGE_LINE_DASH } from '@/lib/pricing';
import { formatCurrency } from '@/lib/utils';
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
  const chartData = data.map((point) => ({ ...point, range: [point.low, point.high] }));
  const lineProps = {
    type: 'monotone',
    stroke: 'var(--color-range)',
    dot: false,
    tooltipType: 'none',
    isAnimationActive: false,
  } as const;

  return (
    <div className="space-y-3">
      <ValueOverTimeChart
        data={chartData}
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
        {/* Faint band between the dashed lines; it also carries the tooltip. */}
        <Area
          dataKey="range"
          type="monotone"
          stroke="none"
          fill="var(--color-range)"
          fillOpacity={hasRange ? 0.08 : 0}
          isAnimationActive={false}
        />
        {hasRange ? (
          <Line {...lineProps} dataKey="low" strokeWidth={1.5} strokeDasharray={RANGE_LINE_DASH} />
        ) : null}
        {hasRange ? (
          <Line {...lineProps} dataKey="high" strokeWidth={1.5} strokeDasharray={RANGE_LINE_DASH} />
        ) : null}
        {hasConfirmed ? <Line {...lineProps} dataKey="confirmed" strokeWidth={2} /> : null}
      </ValueOverTimeChart>
      {hasConfirmed && hasRange ? (
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
          <LegendItem label={t('analytics.grailCost.confirmedLegend')} />
          <LegendItem label={t('analytics.grailCost.rangeLegend')} dashed />
        </ul>
      ) : null}
    </div>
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
