import type { MostWornEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { RankedList, type RankedListSource, type RankedRow } from './ranked-list';

type MostWornListEntry = MostWornEntry & Pick<RankedRow, 'imageUrl' | 'available'>;

/** The most-worn pairs, most worn first. */
export function MostWornList({
  entries,
  source,
}: {
  entries: MostWornListEntry[];
  source?: RankedListSource;
}) {
  const { t } = useTranslation();
  const max = Math.max(...entries.map((entry) => entry.count), 1);

  return (
    <RankedList
      source={source}
      rows={entries.map((entry) => ({
        sneakerId: entry.sneakerId,
        name: entry.name,
        value: t('common.wearCount', { count: entry.count }),
        fraction: entry.count / max,
        imageUrl: entry.imageUrl,
        available: entry.available,
      }))}
    />
  );
}
