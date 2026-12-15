import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartViews } from '@/components/analytics/chart-views';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatSummaryDay } from '@/lib/summaries';

/** A tick every week, so the days stay readable on a phone. */
function weekTicks(days: number) {
  return Array.from({ length: Math.ceil(days / 7) }, (_, index) => index * 7 + 1);
}

/** Wears on each day of one month. */
export function DailyWearsChart({ month, counts }: { month: string; counts: number[] }) {
  const { t } = useTranslation();
  const chartConfig = {
    count: { label: t('charts.wears'), color: 'var(--chart-5)' },
  } satisfies ChartConfig;
  const data = counts.map((count, index) => ({ day: index + 1, count }));
  const caption = t('charts.wearsPerDay');

  const chart = (
    <ChartContainer config={chartConfig} className="h-40 w-full" role="img" aria-label={caption}>
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="day"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          ticks={weekTicks(counts.length)}
        />
        <YAxis width={32} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => formatSummaryDay(month, payload[0]?.payload?.day)}
            />
          }
        />
        <Bar
          dataKey="count"
          fill="var(--color-count)"
          maxBarSize={12}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        />
      </BarChart>
    </ChartContainer>
  );

  return (
    <ChartViews
      chart={chart}
      caption={caption}
      columns={[t('charts.date'), t('charts.wears')]}
      rows={data.map((point) => [formatSummaryDay(month, point.day), String(point.count)])}
    />
  );
}
