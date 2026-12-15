import type { ReactNode } from 'react';
import { CartesianGrid, ComposedChart, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { niceTicks } from '@/lib/analytics';
import { formatCurrency, formatDate } from '@/lib/utils';

const DAY_MS = 86_400_000;
const TICK_COUNT = 6;

/** The x position of a `YYYY-MM-DD` date on the chart's time axis. */
export function toTime(date: string) {
  return Date.parse(date);
}

/** Evenly spaced whole-day ticks, so the labels show real time gaps. */
function timeTicks(times: number[]) {
  const min = Math.min(...times);
  const max = Math.max(...times);
  if (min === max) return [min];
  return Array.from(
    { length: TICK_COUNT },
    (_, index) => Math.round((min + ((max - min) * index) / (TICK_COUNT - 1)) / DAY_MS) * DAY_MS,
  );
}

type ValueOverTimeChartProps<Point extends { date: string }> = {
  data: Point[];
  config: ChartConfig;
  /** The largest value plotted, so the y-axis can stop just above it. */
  yMax: number;
  /** Accessible description of the whole chart. */
  ariaLabel: string;
  /** Tooltip rows for a point: a label on the left and a formatted amount on the right. */
  tooltipRows: (point: Point) => Array<{ label: string; value: string }>;
  /** Optional content under the rows, set apart by a divider (for example, events on that date). */
  tooltipExtra?: (point: Point) => ReactNode;
  /**
   * The series (`Area`, `Line`), as direct children of the chart. Only one should appear in
   * the tooltip; give the others `tooltipType="none"`.
   */
  children: ReactNode;
};

/** Money over time on a date axis, shared by the analytics value charts. */
export function ValueOverTimeChart<Point extends { date: string }>({
  data,
  config,
  yMax,
  ariaLabel,
  tooltipRows,
  tooltipExtra,
  children,
}: ValueOverTimeChartProps<Point>) {
  // A time scale, not one slot per point: points are weekly plus one per event, so a category
  // axis would stretch short gaps and squeeze long ones.
  const yTicks = niceTicks(yMax);
  const points = data.map((point) => ({ ...point, time: toTime(point.date) }));

  return (
    <ChartContainer config={config} className="h-64 w-full" role="img" aria-label={ariaLabel}>
      <ComposedChart data={points} margin={{ top: 20, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          scale="time"
          domain={['dataMin', 'dataMax']}
          ticks={points.length > 0 ? timeTicks(points.map((point) => point.time)) : undefined}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={(value: number) => formatDate(new Date(value).toISOString().slice(0, 10))}
        />
        <YAxis
          width={64}
          tickLine={false}
          axisLine={false}
          domain={yTicks ? [0, yTicks[yTicks.length - 1] ?? 0] : [0, 'auto']}
          ticks={yTicks}
          tickFormatter={(value: number) => formatCurrency(value)}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => formatDate(payload[0]?.payload?.date)}
              formatter={(_value, _name, item) => {
                const extra = tooltipExtra?.(item.payload as Point);
                return (
                  <span className="grid w-full gap-1">
                    {tooltipRows(item.payload as Point).map((row) => (
                      <span
                        key={`${row.label}:${row.value}`}
                        className="flex items-center justify-between gap-4"
                      >
                        <span className="text-muted-foreground">{row.label}</span>
                        <span className="font-medium tabular-nums">{row.value}</span>
                      </span>
                    ))}
                    {extra ? <span className="mt-1 grid gap-1 border-t pt-2">{extra}</span> : null}
                  </span>
                );
              }}
            />
          }
        />
        {children}
      </ComposedChart>
    </ChartContainer>
  );
}
