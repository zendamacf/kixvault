import type { WearsByMonthPoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatMonth } from '@/lib/analytics';
import { ChartViews } from './chart-views';

/** Wears per month over the last year. */
export function WearsChart({ data }: { data: WearsByMonthPoint[] }) {
  const { t } = useTranslation();
  const chartConfig = {
    count: { label: t('charts.wears'), color: 'var(--chart-5)' },
  } satisfies ChartConfig;

  const chart = (
    <ChartContainer
      config={chartConfig}
      className="h-56 w-full"
      role="img"
      aria-label={t('charts.wearsPerMonth')}
    >
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="month"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tickFormatter={(value: string) => formatMonth(value, 'short')}
        />
        <YAxis width={32} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => formatMonth(payload[0]?.payload?.month, 'long')}
            />
          }
        />
        <Bar
          dataKey="count"
          fill="var(--color-count)"
          barSize={16}
          radius={[4, 4, 0, 0]}
          isAnimationActive={false}
        >
          <LabelList
            dataKey="count"
            position="top"
            offset={6}
            fontSize={12}
            fill="var(--foreground)"
            formatter={(value) => (Number(value) > 0 ? String(value) : '')}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );

  return (
    <ChartViews
      chart={chart}
      caption={t('charts.wearsPerMonth')}
      columns={[t('charts.month'), t('charts.wears')]}
      rows={data.map((point) => [formatMonth(point.month, 'long'), String(point.count)])}
    />
  );
}
