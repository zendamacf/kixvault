import { i18n } from '@/i18n';

/** Formats a `YYYY-MM` month for chart labels. */
export function formatMonth(value: string | null | undefined, style: 'short' | 'long'): string {
  if (!value) {
    return i18n.t('common.emptyValue');
  }

  const [year, month] = value.split('-').map(Number);
  if (!year || !month) {
    return value;
  }

  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: style === 'short' ? 'short' : 'long',
    year: style === 'long' || month === 1 ? 'numeric' : undefined,
    timeZone: 'UTC',
  });
}

/** The month's short name with no year, for axis labels that carry the year separately. */
export function formatMonthName(value: string): string {
  const [year, month] = value.split('-').map(Number);
  if (!year || !month) return value;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(undefined, {
    month: 'short',
    timeZone: 'UTC',
  });
}

/**
 * Round-number y ticks from zero that just cover `max`, with at most five steps, so the top of
 * the plot sits close to the data instead of at the next round number Recharts would pick.
 */
export function niceTicks(max: number): number[] | undefined {
  if (!(max > 0)) return undefined;
  for (let power = 0; power <= 9; power += 1) {
    for (const multiplier of [1, 2, 2.5, 5]) {
      const step = multiplier * 10 ** power;
      const count = Math.ceil(max / step);
      if (count <= 5) return Array.from({ length: count + 1 }, (_, index) => index * step);
    }
  }
  return undefined;
}

export const ANALYTICS_RANGES = ['30d', '90d', '1y', 'all'] as const;
export type AnalyticsRange = (typeof ANALYTICS_RANGES)[number];

const RANGE_DAYS: Record<Exclude<AnalyticsRange, 'all'>, number> = {
  '30d': 30,
  '90d': 90,
  '1y': 365,
};
const DAY_MS = 86_400_000;

function daysBefore(date: string, days: number): string {
  return new Date(Date.parse(date) - days * DAY_MS).toISOString().slice(0, 10);
}

/** The first `YYYY-MM-DD` date a range includes, or null for all time. */
export function rangeStart(range: AnalyticsRange, now: Date = new Date()): string | null {
  return range === 'all' ? null : daysBefore(now.toISOString().slice(0, 10), RANGE_DAYS[range]);
}

/** Keeps the dated items on or after `start`. */
export function inRange<Item extends { date: string }>(items: Item[], start: string | null) {
  return start === null ? items : items.filter((item) => item.date >= start);
}

/** Keeps the months that overlap the range, so a 30-day range still shows the month it starts in. */
export function monthsInRange<Item extends { month: string }>(items: Item[], start: string | null) {
  return start === null ? items : items.filter((item) => item.month >= start.slice(0, 7));
}

export type ValueChange = {
  amount: number;
  /** Null when the value `days` ago was zero. */
  fraction: number | null;
  /** Pairs that joined the collection in that time. */
  added: number;
  /** Pairs that left it (sold, gifted, traded and so on). */
  removed: number;
};

/**
 * How much the collection's value moved over the last `days` days of its history. It is the
 * raw movement, not a price change: pairs added or sold in that time move it too, so `added`
 * and `removed` count them. Null when the history does not reach back that far.
 */
export function valueChange(
  points: Array<{ date: string; value: number }>,
  events: Array<{ date: string; type: 'added' | 'removed'; pairs: unknown[] }>,
  days = 30,
): ValueChange | null {
  const latest = points.at(-1);
  if (!latest) return null;

  const target = daysBefore(latest.date, days);
  const base = [...points].reverse().find((point) => point.date <= target);
  if (!base) return null;

  const since = events.filter((event) => event.date > base.date && event.date <= latest.date);
  const count = (type: 'added' | 'removed') =>
    since
      .filter((event) => event.type === type)
      .reduce((sum, event) => sum + event.pairs.length, 0);

  const amount = latest.value - base.value;
  return {
    amount,
    fraction: base.value > 0 ? amount / base.value : null,
    added: count('added'),
    removed: count('removed'),
  };
}
