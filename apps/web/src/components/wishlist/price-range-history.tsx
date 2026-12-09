import type { PriceRangeEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { CartesianGrid, ComposedChart, XAxis, YAxis } from 'recharts';
import { rangeBandSeries, withRange } from '@/components/analytics/range-band';
import { HistoryViews } from '@/components/sneakers/history-views';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { sortSnapshotsAscending } from '@/lib/pricing';
import { formatCurrency, formatDate } from '@/lib/utils';

/** Lowest to highest price across sizes over time, as a band chart or a table. */
export function PriceRangeHistory({ history }: { history: PriceRangeEntry[] }) {
  const { t } = useTranslation();

  return (
    <HistoryViews
      emptyMessage={t('priceRangeHistory.empty')}
      chart={<PriceRangeChart history={history} />}
      headers={[t('priceRangeHistory.low'), t('priceRangeHistory.high')]}
      rows={history.map((entry) => ({
        date: entry.snapshotDate,
        cells: [formatCurrency(entry.low), formatCurrency(entry.high)],
      }))}
    />
  );
}

/** Dashed lowest and highest price lines with the band between them lightly shaded. */
function PriceRangeChart({ history }: { history: PriceRangeEntry[] }) {
  const { t } = useTranslation();
  const data = withRange(sortSnapshotsAscending(history));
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
          {rangeBandSeries({ dot: data.length < 4 })}
        </ComposedChart>
      </ChartContainer>
    </div>
  );
}
