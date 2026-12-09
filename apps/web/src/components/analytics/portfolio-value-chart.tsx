import type { PortfolioValuePoint } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Area } from 'recharts';
import type { ChartConfig } from '@/components/ui/chart';
import { formatCurrency } from '@/lib/utils';
import { ValueOverTimeChart } from './value-over-time-chart';

/** Total market value of the collection over time. */
export function PortfolioValueChart({ data }: { data: PortfolioValuePoint[] }) {
  const { t } = useTranslation();
  const config = {
    value: { label: t('charts.marketValue'), color: 'var(--chart-1)' },
  } satisfies ChartConfig;

  return (
    <ValueOverTimeChart
      data={data}
      config={config}
      ariaLabel={t('charts.valueOverTime')}
      tooltipRows={(point) => [
        {
          label: t('common.pairCount', { count: point.pairs }),
          value: formatCurrency(point.value),
        },
      ]}
    >
      <Area
        dataKey="value"
        type="monotone"
        stroke="var(--color-value)"
        fill="var(--color-value)"
        fillOpacity={0.15}
        strokeWidth={2}
        isAnimationActive={false}
      />
    </ValueOverTimeChart>
  );
}
