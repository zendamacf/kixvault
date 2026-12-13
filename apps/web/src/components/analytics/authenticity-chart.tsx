import type { AuthenticityBreakdown } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { DonutChart } from './donut-chart';

/** Share of authentic pairs and reps in the vault. */
export function AuthenticityChart({ data }: { data: AuthenticityBreakdown }) {
  const { t } = useTranslation();
  const rows = [
    { key: 'authentic', label: t('analytics.byAuthenticity.authentic'), count: data.authentic },
    { key: 'replica', label: t('analytics.byAuthenticity.replica'), count: data.replica },
  ].filter((row) => row.count > 0);

  return <DonutChart rows={rows} ariaLabel={t('charts.pairsPerAuthenticity')} />;
}
