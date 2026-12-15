import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useMediaQuery } from '@/lib/use-media-query';
import { cn } from '@/lib/utils';
import { useRemoveWear } from '@/lib/wear-actions';
import {
  buildMonthGrid,
  type CalendarWear,
  groupWearsByDay,
  parseIsoDate,
  summarizeMonth,
  toIsoDate,
  wasWearJustLogged,
} from '@/lib/wears';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { WearDayList } from './wear-day-list';

// Wearing two pairs in one day is rare, so the cell is built around one large sneaker.
const MAX_THUMBNAILS = 2;

type WearCalendarProps = {
  year: number;
  month: number;
  wears: CalendarWear[];
  onMonthChange: (year: number, month: number) => void;
  onAddWear: (date: string) => void;
};

function wearLabel(wear: CalendarWear): string {
  return `${wear.brand} ${wear.model}`;
}

/** Month grid of worn pairs. Days with wears open a dialog to review or remove them. */
export function WearCalendar({ year, month, wears, onMonthChange, onAddWear }: WearCalendarProps) {
  const { t } = useTranslation();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const removeWear = useRemoveWear();
  const isWide = useMediaQuery('(min-width: 40rem)');
  const listRef = useRef<HTMLDivElement>(null);
  const [scrollToToday, setScrollToToday] = useState(false);

  const weeks = useMemo(() => buildMonthGrid(year, month), [year, month]);
  const wearsByDay = useMemo(() => groupWearsByDay(wears), [wears]);

  const now = new Date();
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth();

  // The phone list is long, so "Today" also brings today's row into view once the month shows.
  useEffect(() => {
    if (!scrollToToday || !isCurrentMonth) {
      return;
    }

    setScrollToToday(false);

    if (!isWide) {
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      listRef.current
        ?.querySelector('[aria-current="date"]')
        ?.scrollIntoView?.({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }, [scrollToToday, isCurrentMonth, isWide]);

  const summary = useMemo(() => summarizeMonth(wears, year, month), [wears, year, month]);

  const today = toIsoDate(new Date());
  const monthLabel = new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });

  function goToMonth(offset: number) {
    const next = new Date(year, month + offset, 1);
    onMonthChange(next.getFullYear(), next.getMonth());
  }

  const weekdays = t('wearCalendar.weekdays', { returnObjects: true }) as string[];
  const selectedWears = selectedDate ? (wearsByDay.get(selectedDate) ?? []) : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-1">
          <h2
            className="mr-2 font-heading text-2xl font-semibold tracking-tight"
            aria-live="polite"
          >
            {monthLabel}
          </h2>
          <Button
            variant="outline"
            size="icon"
            aria-label={t('wearCalendar.previousMonth')}
            onClick={() => goToMonth(-1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t('wearCalendar.nextMonth')}
            onClick={() => goToMonth(1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            const current = new Date();
            setScrollToToday(true);
            onMonthChange(current.getFullYear(), current.getMonth());
          }}
        >
          {t('wearCalendar.today')}
        </Button>
      </div>

      {summary.wearCount > 0 ? (
        <p className="flex flex-wrap items-baseline gap-x-5 gap-y-1 font-heading text-lg">
          <span className="font-semibold">
            {t('common.wearCount', { count: summary.wearCount })}
          </span>
          <span className="font-semibold">
            {t('common.pairCount', { count: summary.pairCount })}
          </span>
          {summary.top && summary.top.count > 1 ? (
            <span className="text-base text-muted-foreground">
              {t('wearCalendar.mostWorn', {
                name: `${summary.top.brand} ${summary.top.model}`,
                count: summary.top.count,
              })}
            </span>
          ) : null}
        </p>
      ) : (
        <p className="text-muted-foreground">{t('wearCalendar.emptyMonth')}</p>
      )}

      {isWide ? (
        <div>
          <div className="grid grid-cols-7 gap-1 pb-1.5 text-center text-xs font-medium text-muted-foreground sm:gap-2">
            {weekdays.map((weekday) => (
              <div key={weekday}>{weekday}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 sm:gap-2">
            {weeks.flat().map((day) => {
              const iso = toIsoDate(day);
              const dayWears = wearsByDay.get(iso) ?? [];
              const inMonth = day.getMonth() === month;
              const isToday = iso === today;
              const isFuture = iso > today;
              const visible = dayWears.slice(0, MAX_THUMBNAILS);
              const extra = dayWears.length - visible.length;
              const worn = dayWears.length > 0;

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isFuture}
                  onClick={() => setSelectedDate(iso)}
                  aria-label={t('wearCalendar.dayLabel', {
                    date: day.toLocaleDateString(undefined, {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                    }),
                    wears: t('common.wearCount', { count: dayWears.length }),
                  })}
                  className={cn(
                    'relative flex min-h-16 flex-col rounded-xl p-0.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:min-h-28 sm:p-1.5',
                    worn
                      ? 'bg-linear-to-t from-primary/15 to-card to-70% bg-card ring-1 ring-border hover:ring-foreground/40'
                      : 'bg-muted/40 hover:bg-muted/70',
                    isFuture &&
                      'cursor-default border border-dashed border-border bg-transparent hover:bg-transparent',
                    !inMonth && 'opacity-50',
                    isToday && 'ring-2 ring-primary hover:ring-primary',
                  )}
                >
                  <span
                    className={cn(
                      'absolute top-0.5 left-0.5 z-10 inline-flex size-4 items-center justify-center rounded-full text-[10px] font-medium sm:top-1.5 sm:left-1.5 sm:size-6 sm:text-xs',
                      !worn && 'text-muted-foreground',
                      worn && 'dark:bg-card',
                      isToday && 'bg-primary text-primary-foreground',
                    )}
                  >
                    {day.getDate()}
                  </span>
                  {worn ? (
                    <span className="flex min-h-0 flex-1 flex-col items-center justify-center">
                      {visible.map((wear) => (
                        <SneakerThumbnail
                          key={wear.id}
                          imageUrl={wear.primaryImage?.url ?? null}
                          alt=""
                          className={cn(
                            'min-h-0 w-full flex-1 basis-0 bg-transparent p-0 text-[10px] leading-tight mix-blend-multiply dark:mix-blend-normal',
                            wasWearJustLogged(wear) && 'wear-settle',
                          )}
                        />
                      ))}
                      {extra > 0 ? (
                        <span className="absolute right-1 bottom-1 rounded-full bg-foreground px-1.5 text-[10px] font-semibold text-background">
                          +{extra}
                        </span>
                      ) : null}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div ref={listRef}>
          <WearDayList
            year={year}
            month={month}
            wearsByDay={wearsByDay}
            onSelectDay={setSelectedDate}
          />
        </div>
      )}

      <Dialog
        open={selectedDate !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedDate(null);
          }
        }}
      >
        <DialogContent className="gap-4 sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {selectedDate
                ? parseIsoDate(selectedDate).toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'long',
                    day: 'numeric',
                  })
                : ''}
            </DialogTitle>
            <DialogDescription>
              {selectedWears.length === 0
                ? t('wearCalendar.nothingLogged')
                : t('wearCalendar.pairsWorn', { count: selectedWears.length })}
            </DialogDescription>
          </DialogHeader>

          {selectedWears.length > 0 ? (
            <ul className="space-y-1">
              {selectedWears.map((wear) => (
                <li key={wear.id} className="flex items-center gap-3 rounded-xl px-1 py-1.5">
                  <SneakerThumbnail
                    imageUrl={wear.primaryImage?.url ?? null}
                    alt=""
                    className="size-16 shrink-0 rounded-lg bg-card p-1 ring-1 ring-border"
                  />
                  <Link
                    to="/sneakers/$sneakerId"
                    params={{ sneakerId: wear.sneakerId }}
                    search={{ from: 'wears' }}
                    className="min-w-0 flex-1 rounded-md text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="block truncate font-medium">
                      <span className="font-normal text-muted-foreground">{wear.brand}</span>{' '}
                      {wear.model}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {wear.nickname
                        ? `"${wear.nickname}"`
                        : wear.colorway || t('common.noColorway')}
                    </span>
                  </Link>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-muted-foreground hover:text-destructive"
                    aria-label={t('wearCalendar.removeLabel', { name: wearLabel(wear) })}
                    disabled={removeWear.isPending}
                    onClick={() =>
                      removeWear.mutate({ sneakerId: wear.sneakerId, wornOn: wear.wornOn })
                    }
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          ) : null}

          <Button
            variant={selectedWears.length === 0 ? 'default' : 'outline'}
            onClick={() => {
              if (selectedDate) {
                onAddWear(selectedDate);
                setSelectedDate(null);
              }
            }}
          >
            <Plus aria-hidden />
            {t('wearCalendar.addPair')}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
