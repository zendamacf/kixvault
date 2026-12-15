import type { SizeBreakdownEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatSize } from '@/lib/sizes';
import { CountBarChart } from './count-bar-chart';

/** Pairs owned in each size, most common first. */
export function SizeChart({ data }: { data: SizeBreakdownEntry[] }) {
  const { t } = useTranslation();
  const rows = data.map((entry) => ({
    label:
      entry.size === null || entry.sizeSystem === null
        ? t('charts.otherSizes')
        : formatSize(Number(entry.size), entry.sizeSystem),
    count: entry.count,
  }));

  return (
    <CountBarChart
      data={rows}
      caption={t('charts.pairsPerSize')}
      labelHeader={t('charts.size')}
      color="var(--chart-3)"
    />
  );
}
