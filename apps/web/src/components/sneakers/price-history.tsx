import type { PriceSnapshotEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatCurrency } from '@/lib/utils';
import { HistoryViews } from './history-views';
import { PriceHistoryChart } from './price-history-chart';

type PriceHistoryProps = {
  history: PriceSnapshotEntry[];
  purchasePrice?: number | null;
};

/** Shows stored market price snapshots for a sneaker as a chart or a table. */
export function PriceHistory({ history, purchasePrice }: PriceHistoryProps) {
  const { t } = useTranslation();

  return (
    <HistoryViews
      emptyMessage={t('priceHistory.empty')}
      chart={<PriceHistoryChart history={history} purchasePrice={purchasePrice} />}
      headers={[t('priceHistory.price')]}
      rows={history.map((entry) => ({
        date: entry.snapshotDate,
        cells: [formatCurrency(entry.price)],
      }))}
    />
  );
}
