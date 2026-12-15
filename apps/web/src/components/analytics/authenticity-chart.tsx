import type { AuthenticityBreakdown } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { SegmentedBar } from './segmented-bar';

export function AuthenticityChart({ data }: { data: AuthenticityBreakdown }) {
  const { t } = useTranslation();
  const rows = [
    {
      key: 'authentic',
      label: t('analytics.byAuthenticity.authentic'),
      count: data.authentic,
      color: 'var(--chart-1)',
    },
    {
      key: 'replica',
      label: t('analytics.byAuthenticity.replica'),
      count: data.replica,
      color: 'var(--chart-2)',
    },
  ].filter((row) => row.count > 0);

  return <SegmentedBar rows={rows} ariaLabel={t('charts.pairsPerAuthenticity')} />;
}
