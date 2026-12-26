import type { LocationBreakdownEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { CountBarChart } from './count-bar-chart';

/** Pairs stored in each location, fullest first, then the pairs without a location. */
export function LocationChart({ data }: { data: LocationBreakdownEntry[] }) {
  const { t } = useTranslation();
  const rows = data.map((entry) => ({
    label:
      entry.type === 'none' ? t('locations.none') : (entry.name ?? t('analytics.byLocation.other')),
    count: entry.count,
  }));

  return (
    <CountBarChart
      data={rows}
      caption={t('charts.pairsPerLocation')}
      labelHeader={t('locations.fieldLabel')}
    />
  );
}
