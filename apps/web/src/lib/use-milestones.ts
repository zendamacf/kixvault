import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { announceMilestones } from '@/lib/milestone-actions';
import {
  evaluateMilestones,
  loadMilestones,
  type MilestoneResult,
  saveMilestones,
} from '@/lib/milestones';
import { statsQueryOptions } from '@/lib/queries';

type Announce = (result: MilestoneResult, currentValue: number | null) => void;

/**
 * Watches the collection stats and celebrates the first time the pair count or the collection
 * value reaches a milestone. What was already reached is remembered in localStorage, per user,
 * so nothing repeats and nothing needs the API. Mount once, in the signed-in layout.
 */
export function useMilestones(userId: string, announce: Announce = announceMilestones) {
  const { data } = useQuery(statsQueryOptions);
  const count = data?.stats.count;
  const value = data?.stats.totalMarketValue ?? null;

  useEffect(() => {
    if (count === undefined) {
      return;
    }

    const stored = loadMilestones(userId);

    // Storage is unavailable, so a milestone could not be remembered and would repeat.
    if (stored === undefined) {
      return;
    }

    const result = evaluateMilestones(stored, { count, totalMarketValue: value });
    const changed =
      stored === null ||
      result.record.pairs !== stored.pairs ||
      result.record.value !== stored.value;

    if (changed && !saveMilestones(userId, result.record)) {
      return;
    }

    announce(result, value);
  }, [userId, count, value, announce]);
}
