import { type ReactNode, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { ChartCardActionsContext } from '@/components/ui/chart-card';
import { SegmentedControl } from '@/components/ui/segmented-control';

type ChartView = 'chart' | 'table';

type ChartViewsProps = {
  /** Names the table for screen readers, usually the chart's own label. */
  caption: string;
  chart: ReactNode;
  /** Column headers. The first column holds the row labels. */
  columns: string[];
  rows: string[][];
  /** Indexes of columns holding sentences rather than numbers: left-aligned and allowed to wrap. */
  textColumns?: number[];
};

/**
 * A chart with a Chart/Table toggle. Charts are drawn as images, so the table is how their
 * values reach screen readers, keyboards and touch screens without a tooltip.
 */
export function ChartViews({ caption, chart, columns, rows, textColumns = [] }: ChartViewsProps) {
  const { t } = useTranslation();
  const [view, setView] = useState<ChartView>('chart');
  const actionsSlot = useContext(ChartCardActionsContext);
  const isTextColumn = (index: number) => index === 0 || textColumns.includes(index);

  const toggle = (
    <SegmentedControl
      label={t('charts.viewLabel', { chart: caption })}
      value={view}
      options={[
        { value: 'chart', label: t('charts.chart') },
        { value: 'table', label: t('charts.table') },
      ]}
      onChange={setView}
      size="sm"
      className="w-fit"
    />
  );

  return (
    <div className="space-y-3">
      {/* In a chart card the toggle sits in its header; on its own it goes above the chart. */}
      {actionsSlot ? createPortal(toggle, actionsSlot) : toggle}
      {view === 'chart' ? (
        chart
      ) : (
        <section
          className="max-h-64 overflow-auto rounded-xl ring-1 ring-border"
          aria-label={caption}
          // A scrollable region has to take focus, or keyboard users can't scroll it.
          // biome-ignore lint/a11y/noNoninteractiveTabindex: see above
          tabIndex={0}
        >
          <table className="w-full text-sm">
            <caption className="sr-only">{caption}</caption>
            <thead className="sticky top-0 bg-muted text-muted-foreground">
              <tr>
                {columns.map((column, index) => (
                  <th
                    key={column}
                    scope="col"
                    className={`px-4 py-2.5 font-medium ${isTextColumn(index) ? 'text-left' : 'text-right'}`}
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((row) => (
                <tr key={row.join('|')}>
                  {row.map((cell, index) =>
                    index === 0 ? (
                      <th
                        key={cell}
                        scope="row"
                        className="px-4 py-2.5 text-left font-normal text-muted-foreground"
                      >
                        {cell}
                      </th>
                    ) : (
                      <td
                        // biome-ignore lint/suspicious/noArrayIndexKey: cells are positional
                        key={index}
                        className={
                          isTextColumn(index)
                            ? 'px-4 py-2.5 text-left'
                            : 'px-4 py-2.5 text-right font-medium tabular-nums'
                        }
                      >
                        {cell}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
