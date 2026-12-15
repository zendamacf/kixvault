import type { CostPerWearEntry, CostPerWearSummary } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatCurrencyPrecise } from '@/lib/utils';
import { RankedList } from './ranked-list';

function Group({
  title,
  entries,
  max,
}: {
  title: string;
  entries: CostPerWearEntry[];
  max: number;
}) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
      <RankedList
        barClassName="bg-chart-5"
        rows={entries.map((entry) => ({
          sneakerId: entry.sneakerId,
          name: entry.name,
          value: formatCurrencyPrecise(entry.costPerWear),
          fraction: max > 0 ? entry.costPerWear / max : 1,
        }))}
      />
    </div>
  );
}

/** The pairs that cost least and most per wear among pairs still in the vault. */
export function CostPerWearCard({ summary }: { summary: CostPerWearSummary }) {
  const { t } = useTranslation();
  const showWorst = summary.worst.length > 1;
  // One scale for both groups, so equal bars mean equal cost.
  const max = Math.max(
    ...summary.best.map((entry) => entry.costPerWear),
    ...(showWorst ? summary.worst.map((entry) => entry.costPerWear) : []),
    0,
  );

  return (
    <div className="space-y-4">
      <Group title={t('analytics.costPerWear.best')} entries={summary.best} max={max} />
      {showWorst ? (
        <Group title={t('analytics.costPerWear.worst')} entries={summary.worst} max={max} />
      ) : null}
    </div>
  );
}
