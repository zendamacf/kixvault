import { getActiveLocale } from '@/i18n';

/** The date of `day` in `month` (`YYYY-MM`), in local time. */
function monthDate(month: string, day = 1): Date {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(year, monthIndex - 1, day);
}

/** "November 2026" for `2026-11`, or "November" without the year. */
export function formatSummaryMonth(month: string, options: { year?: boolean } = {}): string {
  return new Intl.DateTimeFormat(getActiveLocale(), {
    month: 'long',
    ...(options.year === false ? {} : { year: 'numeric' }),
  }).format(monthDate(month));
}

/** "November 3" for `2026-11` and day 3. */
export function formatSummaryDay(month: string, day: number): string {
  return new Intl.DateTimeFormat(getActiveLocale(), { month: 'long', day: 'numeric' }).format(
    monthDate(month, day),
  );
}

/** Text color for a price change: green up, red down, muted when flat or unknown. */
export function gainLossClass(value: number | null) {
  if (value == null || value === 0) return 'text-muted-foreground';
  return value > 0 ? 'text-gain' : 'text-loss';
}

type SummaryMarketValue = {
  start: number | null;
  end: number | null;
  heldChange: number | null;
  addedValue: number | null;
  retiredStartValue: number | null;
};

/**
 * The steps from the value at the start of the month to the value at its end. Whatever the
 * steps do not explain, such as a pair that got its first price mid-month, is `other`, so the
 * column always adds up. `other` is 0 when it rounds to nothing.
 */
export function valueBridge(value: SummaryMarketValue) {
  const start = value.start ?? 0;
  const end = value.end ?? 0;
  const priceChange = value.heldChange ?? 0;
  const added = value.addedValue ?? 0;
  const retired = value.retiredStartValue ?? 0;
  const other = end - (start + priceChange + added - retired);

  return {
    start,
    priceChange: value.heldChange,
    added: value.addedValue,
    retired: value.retiredStartValue,
    other: Math.abs(other) >= 1 ? other : 0,
    end,
  };
}
