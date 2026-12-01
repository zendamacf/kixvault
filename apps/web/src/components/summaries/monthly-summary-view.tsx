import type { MonthlySummaryPair, MonthlySummaryResponse } from '@kixvault/shared';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { formatSummaryMonth } from '@/lib/summaries';
import { cn, formatCurrency, formatGainLoss } from '@/lib/utils';

const PLINTH = 'rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6';

function gainLossClass(value: number | null) {
  if (value == null || value === 0) return 'text-muted-foreground';
  return value > 0 ? 'text-gain' : 'text-loss';
}

/** Links to the pair page, or plain content when the pair was deleted. */
function PairLink({
  pair,
  className,
  children,
}: {
  pair: MonthlySummaryPair;
  className?: string;
  children: ReactNode;
}) {
  if (!pair.available) {
    return <div className={className}>{children}</div>;
  }

  return (
    <Link
      to="/sneakers/$sneakerId"
      params={{ sneakerId: pair.sneakerId }}
      className={cn(
        className,
        'outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring',
      )}
    >
      {children}
    </Link>
  );
}

function MonthNav({ month, direction }: { month: string | null; direction: 'previous' | 'next' }) {
  const { t } = useTranslation();

  if (!month) {
    return <span aria-hidden />;
  }

  const label = formatSummaryMonth(month);
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;

  return (
    <Link
      to="/summaries/$month"
      params={{ month }}
      aria-label={t(`summaries.${direction}`, { month: label })}
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-medium text-muted-foreground outline-none transition-colors hover:bg-card hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
        direction === 'next' && 'flex-row-reverse',
      )}
    >
      <Icon className="size-4" aria-hidden />
      {label}
    </Link>
  );
}

function ValueRow({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-t border-border py-3 text-sm first:border-t-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('font-heading text-lg font-semibold tabular-nums', className)}>{value}</dd>
    </div>
  );
}

function PairGrid({ title, pairs }: { title: string; pairs: MonthlySummaryPair[] }) {
  if (pairs.length === 0) return null;

  return (
    <section className={cn(PLINTH, 'space-y-4')}>
      <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {pairs.map((pair) => (
          <li key={pair.sneakerId}>
            <PairLink pair={pair} className="flex h-full flex-col gap-2 rounded-xl p-2">
              <SneakerThumbnail
                imageUrl={pair.imageUrl}
                alt=""
                className="aspect-[4/3] w-full rounded-lg bg-background p-2"
              />
              <span className="line-clamp-2 text-sm font-medium">{pair.label}</span>
            </PairLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A recap of one month: collection value, wears and the pairs that came and went. */
export function MonthlySummaryView({ data }: { data: MonthlySummaryResponse }) {
  const { t } = useTranslation();
  const { summary } = data;
  const { marketValue } = summary;
  const maxWears = Math.max(...summary.mostWorn.map((pair) => pair.count), 1);

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <header className="space-y-4">
        <nav
          aria-label={t('summaries.navLabel')}
          className="-mx-3 flex items-center justify-between gap-4"
        >
          <MonthNav month={data.previousMonth} direction="previous" />
          <MonthNav month={data.nextMonth} direction="next" />
        </nav>
        <div className="space-y-1">
          <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">
            {t('summaries.eyebrow')}
          </p>
          <h1 className="font-heading text-5xl font-semibold tracking-tight sm:text-6xl">
            {formatSummaryMonth(data.month)}
          </h1>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: t('summaries.stats.value'),
            value: formatCurrency(marketValue.end),
            className: undefined,
          },
          {
            label: t('summaries.stats.priceChange'),
            value: formatGainLoss(marketValue.heldChange),
            className: gainLossClass(marketValue.heldChange),
          },
          { label: t('summaries.stats.wears'), value: String(summary.wears), className: undefined },
          {
            label: t('summaries.stats.pairsWorn'),
            value: String(summary.pairsWorn),
            className: undefined,
          },
        ].map((stat) => (
          <div key={stat.label} className={cn(PLINTH, 'space-y-1')}>
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p
              className={cn(
                'font-heading text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl',
                stat.className,
              )}
            >
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className={cn(PLINTH, 'space-y-2')}>
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              {t('summaries.value.title')}
            </h2>
            <p className="text-sm text-muted-foreground">{t('summaries.value.description')}</p>
          </div>
          <dl>
            <ValueRow
              label={t('summaries.value.priceChange')}
              value={formatGainLoss(marketValue.heldChange)}
              className={gainLossClass(marketValue.heldChange)}
            />
            <ValueRow
              label={t('summaries.value.added', { count: summary.added.length })}
              value={formatCurrency(marketValue.addedValue)}
            />
            <ValueRow
              label={t('summaries.value.retired', { count: summary.retired.length })}
              value={formatCurrency(marketValue.retiredValue)}
            />
            <ValueRow label={t('summaries.value.end')} value={formatCurrency(marketValue.end)} />
          </dl>
        </section>

        <section className={cn(PLINTH, 'space-y-4')}>
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t('summaries.mostWorn.title')}
          </h2>
          {summary.mostWorn.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('summaries.mostWorn.empty')}</p>
          ) : (
            <ol className="space-y-1">
              {summary.mostWorn.map((pair, index) => (
                <li key={pair.sneakerId}>
                  <PairLink pair={pair} className="flex items-center gap-3 rounded-xl p-2">
                    <span className="w-5 shrink-0 text-right text-sm text-muted-foreground tabular-nums">
                      {index + 1}
                    </span>
                    <SneakerThumbnail
                      imageUrl={pair.imageUrl}
                      alt=""
                      className="size-12 shrink-0 rounded-lg bg-background p-1"
                    />
                    <span className="min-w-0 flex-1 space-y-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="truncate font-medium">{pair.label}</span>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {t('common.wearCount', { count: pair.count })}
                        </span>
                      </span>
                      <span className="block h-1.5 rounded-full bg-muted" aria-hidden>
                        <span
                          className="block h-full rounded-full bg-chart-5"
                          style={{ width: `${(pair.count / maxWears) * 100}%` }}
                        />
                      </span>
                    </span>
                  </PairLink>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {summary.added.length > 0 || summary.retired.length > 0 ? (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <PairGrid
            title={t('summaries.added', { count: summary.added.length })}
            pairs={summary.added}
          />
          <PairGrid
            title={t('summaries.retired', { count: summary.retired.length })}
            pairs={summary.retired}
          />
        </div>
      ) : null}
    </div>
  );
}
