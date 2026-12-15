import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { ChartViews } from './chart-views';

type CountBarChartProps = {
  data: Array<{ label: string; count: number }>;
  /** Names the chart and its table for screen readers. */
  caption: string;
  /** Header of the first table column. */
  labelHeader: string;
  color: string;
};

/** Ranked horizontal bars of pairs per label, with a toggle to the same numbers as a table. */
export function CountBarChart({ data, caption, labelHeader, color }: CountBarChartProps) {
  const { t } = useTranslation();
  const chartConfig = {
    count: { label: t('charts.pairs'), color },
  } satisfies ChartConfig;

  const chart = (
    <ChartContainer
      config={chartConfig}
      className="w-full"
      style={{ height: Math.max(data.length * 40 + 24, 120) }}
      role="img"
      aria-label={caption}
    >
      <BarChart data={data} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
        <YAxis
          type="category"
          dataKey="label"
          width={96}
          tickLine={false}
          axisLine={false}
          interval={0}
        />
        <ChartTooltip content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="count" fill="var(--color-count)" radius={4} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );

  return (
    <ChartViews
      chart={chart}
      caption={caption}
      columns={[labelHeader, t('charts.pairs')]}
      rows={data.map((entry) => [entry.label, String(entry.count)])}
    />
  );
}
