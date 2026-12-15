import type { ConditionBreakdownEntry } from '@kixvault/shared';
import { sneakerConditions } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { formatCondition } from '@/lib/utils';
import { SegmentedBar } from './segmented-bar';

// Conditions are ordered, so they share one hue and fade from deadstock to beat. The strength
// belongs to the condition, so a missing one never repaints the others.
const STRENGTH = { deadstock: 100, lightly_worn: 72, worn: 50, beat: 32 } as const;

/** Share of pairs in each condition, best condition first. */
export function ConditionChart({ data }: { data: ConditionBreakdownEntry[] }) {
  const { t } = useTranslation();
  const rows = [...data]
    .sort((a, b) => sneakerConditions.indexOf(a.condition) - sneakerConditions.indexOf(b.condition))
    .map((entry) => ({
      key: entry.condition,
      label: formatCondition(entry.condition),
      count: entry.count,
      color: `color-mix(in oklab, var(--chart-3) ${STRENGTH[entry.condition]}%, var(--card))`,
    }));

  return <SegmentedBar rows={rows} ariaLabel={t('charts.pairsPerCondition')} />;
}
