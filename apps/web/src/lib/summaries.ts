import { getActiveLocale } from '@/i18n';

/** "November 2026" for `2026-11`, or "November" without the year. */
export function formatSummaryMonth(month: string, options: { year?: boolean } = {}): string {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Intl.DateTimeFormat(getActiveLocale(), {
    month: 'long',
    ...(options.year === false ? {} : { year: 'numeric' }),
  }).format(new Date(year, monthIndex - 1, 1));
}
