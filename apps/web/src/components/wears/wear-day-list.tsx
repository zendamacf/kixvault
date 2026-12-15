import { useTranslation } from 'react-i18next';
import { SneakerName } from '@/components/sneakers/sneaker-name';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { cn } from '@/lib/utils';
import { type CalendarWear, formatWearDay, toIsoDate } from '@/lib/wears';
import { MAX_THUMBNAILS, WORN_SURFACE, wearImageClass } from './wear-styles';

type WearDayListProps = {
  year: number;
  month: number;
  wearsByDay: Map<string, CalendarWear[]>;
  onSelectDay: (iso: string) => void;
};

/** Phone layout: one row per day of the month up to today, in calendar order, with large images. */
export function WearDayList({ year, month, wearsByDay, onSelectDay }: WearDayListProps) {
  const { t } = useTranslation();
  const today = toIsoDate(new Date());
  const lastDay = new Date(year, month + 1, 0).getDate();
  const days: Date[] = [];

  for (let day = 1; day <= lastDay; day++) {
    const date = new Date(year, month, day);

    if (toIsoDate(date) > today) {
      break;
    }

    days.push(date);
  }

  return (
    <ul className="space-y-1.5">
      {days.map((day) => {
        const iso = toIsoDate(day);
        const wears = wearsByDay.get(iso) ?? [];
        const worn = wears.length > 0;
        const first = wears[0];
        const label = t('wearCalendar.dayLabel', {
          date: formatWearDay(day),
          wears: t('common.wearCount', { count: wears.length }),
        });

        return (
          <li key={iso}>
            <button
              type="button"
              aria-label={label}
              aria-current={iso === today ? 'date' : undefined}
              onClick={() => onSelectDay(iso)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl p-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                worn ? WORN_SURFACE : 'bg-muted/40 py-1.5 text-muted-foreground',
                iso === today && 'ring-2 ring-primary',
              )}
            >
              <span className="flex w-10 shrink-0 flex-col items-center leading-tight">
                <span className="text-xs">
                  {day.toLocaleDateString(undefined, { weekday: 'short' })}
                </span>
                <span
                  className={cn(
                    'font-heading font-semibold',
                    worn ? 'text-xl text-foreground' : 'text-base',
                  )}
                >
                  {day.getDate()}
                </span>
              </span>

              {worn ? (
                <>
                  <span className="flex shrink-0 gap-1">
                    {wears.slice(0, MAX_THUMBNAILS).map((wear) => (
                      <SneakerThumbnail
                        key={wear.id}
                        imageUrl={wear.primaryImage?.url ?? null}
                        alt=""
                        className={cn('size-14', wearImageClass(wear))}
                      />
                    ))}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    <span className="block truncate font-medium">
                      <SneakerName brand={first.brand} model={first.model} />
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {wears.length > 1
                        ? t('wearCalendar.morePairs', { count: wears.length - 1 })
                        : first.nickname
                          ? `"${first.nickname}"`
                          : first.colorway || t('common.noColorway')}
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-sm">{t('wearCalendar.nothingLoggedShort')}</span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
