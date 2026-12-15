/** Pair counts worth a celebration. */
export const PAIR_MILESTONES = [10, 25, 50, 100, 250, 500] as const;

/**
 * Collection values worth a celebration, in USD (all stored money is USD). Round numbers, not
 * "a new high", so the weekly price refresh moving a figure by a few dollars never fires one.
 */
export const VALUE_MILESTONES = [1_000, 2_500, 5_000, 10_000, 25_000, 50_000, 100_000] as const;

/** The highest milestone already celebrated (or passed before we started watching) for each kind. */
export type MilestoneRecord = { pairs: number; value: number };

export type MilestoneStats = { count: number; totalMarketValue: number | null };

export type MilestoneResult = {
  /** What to store next. */
  record: MilestoneRecord;
  /** The pair count just reached, if any. */
  pairs: number | null;
  /** The value milestone just passed, if any. */
  value: number | null;
};

/** The highest milestone at or below `amount`, or 0 when it has not reached the first. */
function highestReached(milestones: readonly number[], amount: number): number {
  return milestones.filter((milestone) => milestone <= amount).at(-1) ?? 0;
}

/**
 * Decides what to celebrate. With no record yet it only learns where the user already is, so a
 * collection that was big before this feature (or on a new device) does not fire anything. After
 * that a milestone fires once, when the figure first reaches it. Dropping below and coming back
 * never repeats, and passing several at once celebrates only the highest.
 */
export function evaluateMilestones(
  record: MilestoneRecord | null,
  stats: MilestoneStats,
): MilestoneResult {
  const pairsNow = highestReached(PAIR_MILESTONES, stats.count);
  const valueNow = highestReached(VALUE_MILESTONES, stats.totalMarketValue ?? 0);

  if (!record) {
    return { record: { pairs: pairsNow, value: valueNow }, pairs: null, value: null };
  }

  return {
    record: {
      pairs: Math.max(record.pairs, pairsNow),
      value: Math.max(record.value, valueNow),
    },
    pairs: pairsNow > record.pairs ? pairsNow : null,
    value: valueNow > record.value ? valueNow : null,
  };
}

function storageKey(userId: string): string {
  return `kixvault:milestones:${userId}`;
}

/**
 * Reads the stored record. `undefined` means storage is unavailable, so callers must not
 * celebrate (nothing could be remembered); `null` means nothing is stored yet.
 */
export function loadMilestones(userId: string): MilestoneRecord | null | undefined {
  try {
    const raw = window.localStorage.getItem(storageKey(userId));

    if (raw === null) {
      return null;
    }

    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'pairs' in parsed &&
      'value' in parsed &&
      typeof parsed.pairs === 'number' &&
      typeof parsed.value === 'number'
    ) {
      return { pairs: parsed.pairs, value: parsed.value };
    }

    // Unreadable data is treated like a first visit: learn the current position silently.
    return null;
  } catch {
    return undefined;
  }
}

/** Returns whether the record was stored. */
export function saveMilestones(userId: string, record: MilestoneRecord): boolean {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(record));
    return true;
  } catch {
    return false;
  }
}
