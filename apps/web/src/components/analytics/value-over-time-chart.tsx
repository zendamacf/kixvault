import type { ReactNode } from 'react';
import { CartesianGrid, ComposedChart, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { formatCurrency, formatDate } from '@/lib/utils';

type ValueOverTimeChartProps<Point extends { date: string }> = {
  data: Point[];
  config: ChartConfig;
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
  ariaLabel,
  tooltipRows,
  tooltipExtra,
  children,
}: ValueOverTimeChartProps<Point>) {
  return (
    <ChartContainer config={config} className="h-64 w-full" role="img" aria-label={ariaLabel}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={(value: string) => formatDate(value)}
        />
        <YAxis
          width={64}
          tickLine={false}
          axisLine={false}
          domain={['auto', 'auto']}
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
