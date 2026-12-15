import type { WearsByMonthPoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatMonth, formatMonthName } from '@/lib/analytics';
import { ChartViews } from './chart-views';

/** Fewer months than this with a wear, and a total reads better than a chart of mostly empty bars. */
const MIN_MONTHS_FOR_CHART = 3;

/** A month's name, with its year on a second line at the start and each January. */
function MonthTick({
  x,
  y,
  payload,
}: {
  x?: number;
  y?: number;
  payload?: { value: string; index: number };
}) {
  if (!payload || x === undefined || y === undefined) return null;
  const showYear = payload.index === 0 || payload.value.endsWith('-01');

  return (
    <text x={x} y={y} textAnchor="middle" fontSize={12} fill="var(--muted-foreground)">
      <tspan x={x} dy="0.8em">
        {formatMonthName(payload.value)}
      </tspan>
      {showYear ? (
        <tspan x={x} dy="1.25em">
          {payload.value.slice(0, 4)}
        </tspan>
      ) : null}
    </text>
  );
}

/**
 * Wears per month over the last year. With wears in only a couple of months it shows the total
 * instead, since a chart of mostly empty bars says less than the number.
 */
export function WearsChart({ data }: { data: WearsByMonthPoint[] }) {
  const { t } = useTranslation();
  const chartConfig = {
    count: { label: t('charts.wears'), color: 'var(--chart-5)' },
  } satisfies ChartConfig;

  const total = data.reduce((sum, point) => sum + point.count, 0);
  if (data.filter((point) => point.count > 0).length < MIN_MONTHS_FOR_CHART) {
    return (
      <div className="space-y-1">
        <p className="font-heading text-5xl font-semibold tracking-tight">{total}</p>
        <p className="text-sm text-muted-foreground">
          {t('analytics.wearsPerMonth.total', { count: total })}
        </p>
        <p className="text-xs text-muted-foreground">
          {t('analytics.wearsPerMonth.chartHint', { count: MIN_MONTHS_FOR_CHART })}
        </p>
      </div>
    );
  }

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
          height={44}
          interval="preserveStartEnd"
          tickFormatter={(value: string) => formatMonthName(value)}
          tick={<MonthTick />}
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
