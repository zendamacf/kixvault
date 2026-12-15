import type { MonthlySummaryPair, MonthlySummaryResponse } from '@kixvault/shared';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Minus, Plus } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { MostWornList } from '@/components/analytics/most-worn-list';
import { BackLink } from '@/components/layout/back-link';
import { collapseRepeatedBrand } from '@/components/sneakers/sneaker-name';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { DailyWearsChart } from '@/components/summaries/daily-wears-chart';
import { ValueBridge } from '@/components/summaries/value-bridge';
import { ChartCard } from '@/components/ui/chart-card';
import { StatTile } from '@/components/ui/stat-tile';
import { formatSummaryMonth, gainLossClass } from '@/lib/summaries';
import { useCountUp } from '@/lib/use-count-up';
import { cn, formatCurrency, formatGainLoss, formatPercent } from '@/lib/utils';

/** Links to the pair page, or plain content when the pair was deleted. */
function PairLink({
  pair,
  month,
  className,
  children,
}: {
  pair: MonthlySummaryPair;
  month: string;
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
      search={{ from: 'summaries', month }}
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

function PairGrid({
  title,
  icon: Icon,
  pairs,
  month,
}: {
  title: string;
  icon: typeof Plus;
  pairs: MonthlySummaryPair[];
  month: string;
}) {
  if (pairs.length === 0) return null;

  return (
    <ChartCard
      title={
        <>
          <Icon className="mr-2 inline size-4 align-[-0.125em] text-muted-foreground" aria-hidden />
          {title}
        </>
      }
    >
      {/* Three across when the card is full width, two when it shares the row. */}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2">
        {pairs.map((pair) => (
          <li key={pair.sneakerId}>
            <PairLink
              pair={pair}
              month={month}
              className="flex h-full flex-col gap-2 rounded-xl p-2"
            >
              <SneakerThumbnail
                imageUrl={pair.imageUrl}
                alt=""
                className="aspect-[4/3] w-full rounded-lg bg-background p-2"
              />
              <span className="line-clamp-2 text-sm font-medium">
                {collapseRepeatedBrand(pair.label)}
              </span>
            </PairLink>
          </li>
        ))}
      </ul>
    </ChartCard>
  );
}

/** A recap of one month: collection value, wears and the pairs that came and went. */
export function MonthlySummaryView({ data }: { data: MonthlySummaryResponse }) {
  const { t } = useTranslation();
  const { summary } = data;
  const { marketValue } = summary;
  const hasMoves = summary.added.length > 0 || summary.retired.length > 0;
  // Summaries saved before the bridge and the daily wears were stored have neither, until the
  // job rebuilds them.
  const hasDetails = summary.dailyWears.length > 0;
  const hasValue = marketValue.start !== null || marketValue.end !== null;
  const { heldChangeFraction } = marketValue;
  // Each month counts up the first time it is opened in a session, like the other page totals.
  const valueFigure = useCountUp(marketValue.end ?? 0, `summary-value:${data.month}`);
  const changeFigure = useCountUp(
    Math.abs(marketValue.heldChange ?? 0),
    `summary-change:${data.month}`,
  );

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <header className="space-y-4">
        <BackLink to="/">{t('common.backToCollection')}</BackLink>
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
          <h1 className="font-heading text-4xl font-semibold tracking-tight">
            {formatSummaryMonth(data.month)}
          </h1>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <StatTile
          hero
          className="col-span-2 lg:col-span-1"
          label={t('summaries.stats.value')}
          value={marketValue.end === null ? formatCurrency(null) : formatCurrency(valueFigure)}
        >
          <p>{t('summaries.stats.valueNote')}</p>
        </StatTile>
        <StatTile
          label={t('summaries.stats.priceChange')}
          value={
            marketValue.heldChange === null
              ? formatGainLoss(null)
              : formatGainLoss(Math.sign(marketValue.heldChange) * changeFigure)
          }
          valueClassName={gainLossClass(marketValue.heldChange)}
        >
          <p>
            {heldChangeFraction !== null
              ? t('summaries.stats.priceChangePercent', {
                  percent: formatPercent(heldChangeFraction, {
                    maximumFractionDigits: 1,
                    signDisplay: 'exceptZero',
                  }),
                })
              : t('summaries.stats.priceChangeNote')}
          </p>
        </StatTile>
        <StatTile label={t('summaries.stats.wears')} value={String(summary.wears)}>
          {summary.previousWears !== null ? (
            <p>{t('summaries.stats.wearsLastMonth', { count: summary.previousWears })}</p>
          ) : null}
        </StatTile>
        <StatTile label={t('summaries.stats.pairsWorn')} value={String(summary.pairsWorn)}>
          {summary.pairsInVault > 0 ? (
            <p>{t('summaries.stats.pairsOf', { count: summary.pairsInVault })}</p>
          ) : null}
        </StatTile>
      </div>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {hasDetails && hasValue ? (
          <ChartCard
            title={t('summaries.bridge.title')}
            description={t('summaries.bridge.description')}
          >
            <ValueBridge marketValue={marketValue} />
          </ChartCard>
        ) : null}

        <ChartCard
          className={hasDetails && hasValue ? undefined : 'lg:col-span-2'}
          title={t('summaries.mostWorn.title')}
          description={t('summaries.mostWorn.description')}
          emptyMessage={t('summaries.mostWorn.empty')}
          isEmpty={summary.mostWorn.length === 0}
        >
          <MostWornList
            source={{ from: 'summaries', month: data.month }}
            entries={summary.mostWorn.map((pair) => ({
              sneakerId: pair.sneakerId,
              name: collapseRepeatedBrand(pair.label),
              count: pair.count,
              imageUrl: pair.imageUrl,
              available: pair.available,
            }))}
          />
        </ChartCard>
      </div>

      {hasDetails && summary.wears > 0 ? (
        <ChartCard
          title={t('summaries.dailyWears.title')}
          description={t('summaries.dailyWears.description')}
        >
          <DailyWearsChart month={data.month} counts={summary.dailyWears} />
        </ChartCard>
      ) : null}

      {hasMoves ? (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <PairGrid
            title={t('summaries.added', { count: summary.added.length })}
            icon={Plus}
            pairs={summary.added}
            month={data.month}
          />
          <PairGrid
            title={t('summaries.retired', { count: summary.retired.length })}
            icon={Minus}
            pairs={summary.retired}
            month={data.month}
          />
        </div>
      ) : null}
    </div>
  );
}
