import type { Analytics } from '@kixvault/shared';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MiniBars, Sparkline } from '@/components/ui/sparkline';
import { StatTile } from '@/components/ui/stat-tile';
import { valueChange } from '@/lib/analytics';
import { useCountUp } from '@/lib/use-count-up';
import {
  formatCurrency,
  formatCurrencyPrecise,
  formatGainLoss,
  formatMonthInitial,
  formatPercent,
} from '@/lib/utils';

/** The few numbers to read first: what the collection is worth now, and a month of context. */
export function KpiRow({ analytics }: { analytics: Analytics }) {
  const { t } = useTranslation();
  const latest = analytics.portfolioValue.at(-1);
  const change = valueChange(analytics.portfolioValue, analytics.portfolioEvents);
  const thisMonth = analytics.wearsByMonth.at(-1);
  const lastMonth = analytics.wearsByMonth.at(-2);
  const average = analytics.costPerWear.average;
  const emptyValue = t('common.emptyValue');
  const recentMonths = analytics.wearsByMonth.slice(-6);
  const recentWears = recentMonths.map((month) => month.count);
  const bestValue = analytics.costPerWear.best[0];
  const topBrand = [...analytics.brands].sort((a, b) => b.count - a.count)[0];
  const value = useCountUp(latest?.value ?? 0, 'kpi-value');

  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <StatTile
        hero
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.value')}
        value={latest ? formatCurrency(value) : emptyValue}
        visual={
          <Sparkline
            values={analytics.portfolioValue.slice(-30).map((point) => point.value)}
            className="text-chart-1"
          />
        }
      >
        {change ? (
          <>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">
                {change.amount < 0 ? (
                  <ArrowDownRight className="size-3.5" aria-hidden />
                ) : (
                  <ArrowUpRight className="size-3.5" aria-hidden />
                )}
                {formatGainLoss(change.amount)}
                {change.fraction !== null
                  ? ` (${formatPercent(change.fraction, {
                      maximumFractionDigits: 1,
                      signDisplay: 'exceptZero',
                    })})`
                  : ''}
              </span>
              <span>{t('analytics.kpi.change30')}</span>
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
        {analytics.trackedPairs < analytics.totalPairs ? (
          <p className="text-xs">
            {t('analytics.kpi.valueBasis', {
              tracked: analytics.trackedPairs,
              total: analytics.totalPairs,
            })}
          </p>
        ) : null}
      </StatTile>

      <StatTile
        label={t('analytics.kpi.pairs')}
        value={String(analytics.totalPairs)}
        visual={<BrandStrip brands={analytics.brands} />}
      >
        {analytics.trackedPairs < analytics.totalPairs ? (
          <p>{t('analytics.kpi.pairsPriced', { tracked: analytics.trackedPairs })}</p>
        ) : null}
        {topBrand ? (
          <p>{t('analytics.kpi.topBrand', { brand: topBrand.label, count: topBrand.count })}</p>
        ) : null}
      </StatTile>

      <StatTile
        label={t('analytics.kpi.wearsThisMonth')}
        value={thisMonth ? String(thisMonth.count) : emptyValue}
        visual={
          recentWears.filter((count) => count > 0).length >= 2 ? (
            <MiniBars
              values={recentWears}
              labels={recentMonths.map((month) => formatMonthInitial(month.month))}
              className="text-chart-1"
            />
          ) : null
        }
      >
        {lastMonth ? <p>{t('analytics.kpi.wearsLastMonth', { count: lastMonth.count })}</p> : null}
      </StatTile>

      <StatTile
        className="col-span-2 lg:col-span-1"
        label={t('analytics.kpi.costPerWear')}
        value={average !== null ? formatCurrencyPrecise(average) : emptyValue}
      >
        {average !== null ? <p>{t('analytics.kpi.costPerWearNote')}</p> : null}
        {bestValue ? (
          <p>
            {t('analytics.kpi.costPerWearBest', {
              name: bestValue.name,
              value: formatCurrencyPrecise(bestValue.costPerWear),
            })}
          </p>
        ) : null}
      </StatTile>
    </div>
  );
}

/** The mix of brands as one thin bar. The text beside it names the leader, so color is not the message. */
function BrandStrip({ brands }: { brands: Analytics['brands'] }) {
  const top = [...brands].sort((a, b) => b.count - a.count).slice(0, 5);

  if (top.length < 2) {
    return null;
  }

  return (
    <div aria-hidden className="flex h-2 gap-0.5 overflow-hidden rounded-full">
      {top.map((brand, index) => (
        <div
          key={brand.label}
          style={{ flex: `${brand.count} 1 0`, backgroundColor: `var(--chart-${index + 1})` }}
        />
      ))}
    </div>
  );
}
