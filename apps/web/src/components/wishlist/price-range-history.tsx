import type { PriceRangeEntry } from '@kixvault/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { RANGE_LINE_DASH, sortSnapshotsAscending } from '@/lib/pricing';
import { formatCurrency, formatDate } from '@/lib/utils';

type PriceRangeView = 'chart' | 'table';

/** Lowest to highest price across sizes over time, as a band chart or a table. */
export function PriceRangeHistory({ history }: { history: PriceRangeEntry[] }) {
  const { t } = useTranslation();
  const [view, setView] = useState<PriceRangeView>('chart');

  if (history.length === 0) {
    return (
      <p className="rounded-2xl bg-card px-4 py-6 text-sm text-muted-foreground ring-1 ring-border">
        {t('priceRangeHistory.empty')}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <SegmentedControl
        label={t('priceHistory.viewLabel')}
        value={view}
        options={[
          { value: 'chart', label: t('priceHistory.chart') },
          { value: 'table', label: t('priceHistory.table') },
        ]}
        onChange={setView}
      />
      {view === 'chart' ? (
        <PriceRangeChart history={history} />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">{t('priceHistory.date')}</th>
                <th className="px-4 py-2.5 text-right font-medium">{t('priceRangeHistory.low')}</th>
                <th className="px-4 py-2.5 text-right font-medium">
                  {t('priceRangeHistory.high')}
                </th>
              </tr>
            </thead>
            <tbody>
              {history.map((entry) => (
                <tr key={entry.snapshotDate} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-2.5 text-muted-foreground">
                    {formatDate(entry.snapshotDate)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                    {formatCurrency(entry.low)}
                  </td>
                  <td className="px-4 py-2.5 text-right font-medium tabular-nums">
                    {formatCurrency(entry.high)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Dashed lowest and highest price lines with the band between them lightly shaded. */
function PriceRangeChart({ history }: { history: PriceRangeEntry[] }) {
  const { t } = useTranslation();
  const data = sortSnapshotsAscending(history).map((entry) => ({
    ...entry,
    range: [entry.low, entry.high],
  }));
  const chartConfig = {
    range: { label: t('priceRangeHistory.range'), color: 'var(--chart-2)' },
  } satisfies ChartConfig;

  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-border">
      <ChartContainer
        config={chartConfig}
        className="h-56 w-full"
        role="img"
        aria-label={t('priceRangeHistory.chartLabel')}
      >
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="snapshotDate"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            tickFormatter={(value: string) => formatDate(value)}
          />
          <YAxis
            width={56}
            tickLine={false}
            axisLine={false}
            domain={['auto', 'auto']}
            tickFormatter={(value: number) => formatCurrency(value)}
          />
          <ChartTooltip
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => formatDate(payload[0]?.payload?.snapshotDate)}
                formatter={(_value, _name, item) =>
                  t('wishlist.card.priceRange', {
                    low: formatCurrency(item.payload.low),
                    high: formatCurrency(item.payload.high),
                  })
                }
              />
            }
          />
          {/* The band carries the tooltip; the dashed lines draw its edges. */}
          <Area
            dataKey="range"
            type="monotone"
            stroke="none"
            fill="var(--color-range)"
            fillOpacity={0.08}
            isAnimationActive={false}
          />
          {(['low', 'high'] as const).map((dataKey) => (
            <Line
              key={dataKey}
              dataKey={dataKey}
              type="monotone"
              stroke="var(--color-range)"
              strokeWidth={1.5}
              strokeDasharray={RANGE_LINE_DASH}
              dot={data.length < 4}
              tooltipType="none"
              isAnimationActive={false}
            />
          ))}
        </ComposedChart>
      </ChartContainer>
    </div>
  );
}
