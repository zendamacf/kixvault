import type { SizeBreakdownEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatSize } from '@/lib/sizes';
import { DonutChart } from './donut-chart';

/** Share of pairs in each size. */
export function SizeChart({ data }: { data: SizeBreakdownEntry[] }) {
  const { t } = useTranslation();
  const rows = data.map((entry, index) => ({
    key: `size${index}`,
    label:
      entry.size === null || entry.sizeSystem === null
        ? t('charts.otherSizes')
        : formatSize(Number(entry.size), entry.sizeSystem),
    count: entry.count,
  }));

  return <DonutChart rows={rows} ariaLabel={t('charts.pairsPerSize')} />;
}
