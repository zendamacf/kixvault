import { Cell, Pie, PieChart } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

export type DonutRow = { key: string; label: string; count: number };

/**
 * A donut of `rows` with a legend beside it. The legend doubles as the chart's text alternative.
 * Rows take the chart palette in order, so keep them to five or fewer. The legend swatches use
 * the palette directly: the chart's `--color-<key>` variables only exist inside the container.
 */
export function DonutChart({ rows, ariaLabel }: { rows: DonutRow[]; ariaLabel: string }) {
  const chartConfig: ChartConfig = Object.fromEntries(
    rows.map((row, index) => [
      row.key,
      { label: row.label, color: `var(--chart-${(index % 5) + 1})` },
    ]),
  );

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
      <ChartContainer
        config={chartConfig}
        className="aspect-square h-48 shrink-0"
        role="img"
        aria-label={ariaLabel}
      >
        <PieChart>
          <ChartTooltip content={<ChartTooltipContent hideLabel nameKey="key" />} />
          <Pie
            data={rows}
            dataKey="count"
            nameKey="key"
            innerRadius={48}
            strokeWidth={2}
            isAnimationActive={false}
          >
            {rows.map((row) => (
              <Cell key={row.key} fill={`var(--color-${row.key})`} />
            ))}
          </Pie>
        </PieChart>
      </ChartContainer>
      <ul className="w-full space-y-2 text-sm">
        {rows.map((row, index) => (
          <li key={row.key} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-2">
              <span
                className="size-3 rounded-sm"
                style={{ backgroundColor: `var(--chart-${(index % 5) + 1})` }}
                aria-hidden="true"
              />
              {row.label}
            </span>
            <span className="font-medium tabular-nums">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
