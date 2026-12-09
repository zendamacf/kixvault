import type { ConditionBreakdownEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatCondition } from '@/lib/utils';
import { DonutChart } from './donut-chart';

/** Share of pairs in each condition. */
export function ConditionChart({ data }: { data: ConditionBreakdownEntry[] }) {
  const { t } = useTranslation();
  const rows = data.map((entry) => ({
    key: entry.condition,
    label: formatCondition(entry.condition),
    count: entry.count,
  }));

  return <DonutChart rows={rows} ariaLabel={t('charts.pairsPerCondition')} />;
}
