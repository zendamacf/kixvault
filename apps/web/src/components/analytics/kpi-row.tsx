import type { Analytics } from '@kixvault/shared';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { valueChange } from '@/lib/analytics';
import { cn, formatCurrency, formatCurrencyPrecise, formatGainLoss } from '@/lib/utils';

function Tile({
  label,
  value,
  hero = false,
  className,
  children,
}: {
  label: string;
  value: string;
  hero?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('min-w-0 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5', className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          'font-heading font-semibold tracking-tight',
          hero ? 'mt-1 text-5xl' : 'mt-1 text-3xl',
        )}
      >
        {value}
      </p>
      {children ? (
        <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}

/** The few numbers to read first: what the collection is worth now, and a month of context. */
export function KpiRow({ analytics }: { analytics: Analytics }) {
  const { t } = useTranslation();
  const latest = analytics.portfolioValue.at(-1);
  const change = valueChange(analytics.portfolioValue, analytics.portfolioEvents);
  const thisMonth = analytics.wearsByMonth.at(-1);
  const lastMonth = analytics.wearsByMonth.at(-2);
  const average = analytics.costPerWear.average;
  const emptyValue = t('common.emptyValue');

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <Tile
        hero
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.value')}
        value={latest ? formatCurrency(latest.value) : emptyValue}
      >
        {change ? (
          <>
            <p>
              <span className="font-medium text-foreground">
                {formatGainLoss(change.amount)}
                {change.fraction !== null
                  ? ` (${change.fraction.toLocaleString(undefined, {
                      style: 'percent',
                      maximumFractionDigits: 1,
                      signDisplay: 'exceptZero',
                    })})`
                  : ''}
              </span>{' '}
              {t('analytics.kpi.change30')}
            </p>
            {change.added > 0 || change.removed > 0 ? (
              <p className="text-xs">
                {[
                  change.added > 0 ? t('analytics.kpi.pairsAdded', { count: change.added }) : '',
                  change.removed > 0 ? t('analytics.kpi.pairsLeft', { count: change.removed }) : '',
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
            ) : null}
          </>
        ) : null}
      </Tile>

      <Tile label={t('analytics.kpi.pairs')} value={String(analytics.totalPairs)}>
        {analytics.trackedPairs < analytics.totalPairs ? (
          <p>{t('analytics.kpi.pairsPriced', { tracked: analytics.trackedPairs })}</p>
        ) : null}
      </Tile>

      <Tile
        label={t('analytics.kpi.wearsThisMonth')}
        value={thisMonth ? String(thisMonth.count) : emptyValue}
      >
        {lastMonth ? <p>{t('analytics.kpi.wearsLastMonth', { count: lastMonth.count })}</p> : null}
      </Tile>

      <Tile
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.costPerWear')}
        value={average !== null ? formatCurrencyPrecise(average) : emptyValue}
      >
        {average !== null ? <p>{t('analytics.kpi.costPerWearNote')}</p> : null}
      </Tile>
    </div>
  );
}
