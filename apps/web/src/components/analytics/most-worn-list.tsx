import type { MostWornEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { RankedList } from './ranked-list';

/** The most-worn pairs, most worn first. */
export function MostWornList({ entries }: { entries: MostWornEntry[] }) {
  const { t } = useTranslation();
  const max = Math.max(...entries.map((entry) => entry.count), 1);

  return (
    <RankedList
      // Wears are chart-5 everywhere, as in the wears per month chart.
      barClassName="bg-chart-5"
      rows={entries.map((entry) => ({
        sneakerId: entry.sneakerId,
        name: entry.name,
        value: t('common.wearCount', { count: entry.count }),
        fraction: entry.count / max,
      }))}
    />
  );
}
