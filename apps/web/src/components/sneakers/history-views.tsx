import type { ReactNode } from 'react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { formatDate } from '@/lib/utils';

type HistoryView = 'chart' | 'table';

type HistoryViewsProps = {
  /** Shown instead of the views when there are no rows. */
  emptyMessage: string;
  chart: ReactNode;
  /** Column headers after the date column. */
  headers: string[];
  /** One row per date, newest first: the date and the amounts for `headers`. */
  rows: Array<{ date: string; cells: ReactNode[] }>;
};

/** Price history shown as a chart or a table, with a toggle between them. */
export function HistoryViews({ emptyMessage, chart, headers, rows }: HistoryViewsProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<HistoryView>('chart');

  if (rows.length === 0) {
    return (
      <p className="rounded-2xl bg-card px-4 py-6 text-sm text-muted-foreground ring-1 ring-border">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <SegmentedControl
        label={t('priceHistory.viewLabel')}
        value={view}
        options={[
          { value: 'chart', label: t('priceHistory.chart') },
          { value: 'table', label: t('priceHistory.table') },
        ]}
        onChange={setView}
      />
      {view === 'chart' ? (
        chart
      ) : (
        <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">{t('priceHistory.date')}</th>
                {headers.map((header) => (
                  <th key={header} className="px-4 py-2.5 text-right font-medium">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.date} className="border-b border-border last:border-b-0">
                  <td className="px-4 py-2.5 text-muted-foreground">{formatDate(row.date)}</td>
                  {row.cells.map((cell, index) => (
                    <td
                      key={headers[index]}
                      className="px-4 py-2.5 text-right font-medium tabular-nums"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
