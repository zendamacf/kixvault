import { toast } from 'sonner';
import { i18n } from '@/i18n';
import { celebrate } from '@/lib/celebrate';
import type { MilestoneResult } from '@/lib/milestones';
import { formatCurrency } from '@/lib/utils';

/** Pair counts with their own line in the catalog; anything else falls back to the generic one. */
const PAIR_LINES = new Set([10, 25, 50, 100]);

/** Confetti plus a toast for each milestone just reached. Confetti plays once for the pair. */
export function announceMilestones(result: MilestoneResult, currentValue: number | null) {
  if (result.pairs === null && result.value === null) {
    return;
  }

  celebrate('big');

  if (result.pairs !== null) {
    toast.success(i18n.t('milestones.pairs.title', { count: result.pairs }), {
      description: i18n.t(
        PAIR_LINES.has(result.pairs)
          ? `milestones.pairs.line${result.pairs}`
          : 'milestones.pairs.lineDefault',
      ),
      duration: 8000,
    });
  }

  if (result.value !== null) {
    toast.success(i18n.t('milestones.value.title'), {
      description: i18n.t('milestones.value.description', {
        value: formatCurrency(currentValue ?? result.value),
      }),
      duration: 8000,
    });
  }
}
