import { Area, Line } from 'recharts';
import { RANGE_LINE_DASH } from '@/lib/pricing';

/** Adds the `range` tuple that `rangeBandSeries` draws its band from. */
export function withRange<Point extends { low: number; high: number }>(points: Point[]) {
  return points.map((point) => ({ ...point, range: [point.low, point.high] }));
}

/**
 * Recharts series for a price range: a faint band between `low` and `high`, which carries the
 * tooltip, and dashed lines along both edges. Use with `withRange` data and a chart config
 * entry named `range`. Returned as elements, not a component, because Recharts only draws
 * series that are direct children of the chart. With `visible` false only an invisible band
 * is drawn, so the tooltip still works.
 */
export function rangeBandSeries({ dot = false, visible = true } = {}) {
  return [
    <Area
      key="range"
      dataKey="range"
      type="monotone"
      stroke="none"
      fill="var(--color-range)"
      fillOpacity={visible ? 0.08 : 0}
      isAnimationActive={false}
    />,
    ...(visible
      ? (['low', 'high'] as const).map((dataKey) => (
          <Line
            key={dataKey}
            dataKey={dataKey}
            type="monotone"
            stroke="var(--color-range)"
            strokeWidth={1.5}
            strokeDasharray={RANGE_LINE_DASH}
            dot={dot}
            tooltipType="none"
            isAnimationActive={false}
          />
        ))
      : []),
  ];
}
