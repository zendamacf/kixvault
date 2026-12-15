import type { Analytics } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { StatTile } from '@/components/ui/stat-tile';
import { valueChange } from '@/lib/analytics';
import { useCountUp } from '@/lib/use-count-up';
import { formatCurrency, formatCurrencyPrecise, formatGainLoss, formatPercent } from '@/lib/utils';

/** The few numbers to read first: what the collection is worth now, and a month of context. */
export function KpiRow({ analytics }: { analytics: Analytics }) {
  const { t } = useTranslation();
  const latest = analytics.portfolioValue.at(-1);
  const change = valueChange(analytics.portfolioValue, analytics.portfolioEvents);
  const thisMonth = analytics.wearsByMonth.at(-1);
  const lastMonth = analytics.wearsByMonth.at(-2);
  const average = analytics.costPerWear.average;
  const emptyValue = t('common.emptyValue');
  const value = useCountUp(latest?.value ?? 0, 'kpi-value');

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <StatTile
        hero
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.value')}
        value={latest ? formatCurrency(value) : emptyValue}
      >
        {change ? (
          <>
            <p>
              <span className="font-medium text-foreground">
                {formatGainLoss(change.amount)}
                {change.fraction !== null
                  ? ` (${formatPercent(change.fraction, {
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
      </StatTile>

      <StatTile label={t('analytics.kpi.pairs')} value={String(analytics.totalPairs)}>
        {analytics.trackedPairs < analytics.totalPairs ? (
          <p>{t('analytics.kpi.pairsPriced', { tracked: analytics.trackedPairs })}</p>
        ) : null}
      </StatTile>

      <StatTile
        label={t('analytics.kpi.wearsThisMonth')}
        value={thisMonth ? String(thisMonth.count) : emptyValue}
      >
        {lastMonth ? <p>{t('analytics.kpi.wearsLastMonth', { count: lastMonth.count })}</p> : null}
      </StatTile>

      <StatTile
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.costPerWear')}
        value={average !== null ? formatCurrencyPrecise(average) : emptyValue}
      >
        {average !== null ? <p>{t('analytics.kpi.costPerWearNote')}</p> : null}
      </StatTile>
    </div>
  );
}
