import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AuthenticityChart } from '@/components/analytics/authenticity-chart';
import { BrandChart } from '@/components/analytics/brand-chart';
import { ConditionChart } from '@/components/analytics/condition-chart';
import { CostPerWearCard } from '@/components/analytics/cost-per-wear-card';
import { GrailListCostChart } from '@/components/analytics/grail-list-cost-chart';
import { KpiRow } from '@/components/analytics/kpi-row';
import { LocationChart } from '@/components/analytics/location-chart';
import { MostWornList } from '@/components/analytics/most-worn-list';
import { PortfolioValueChart } from '@/components/analytics/portfolio-value-chart';
import { RealizedGains } from '@/components/analytics/realized-gains';
import { SizeChart } from '@/components/analytics/size-chart';
import { WearsChart } from '@/components/analytics/wears-chart';
import { ChartCard } from '@/components/ui/chart-card';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ANALYTICS_RANGES,
  type AnalyticsRange,
  inRange,
  monthsInRange,
  rangeStart,
} from '@/lib/analytics';
import { analyticsQueryOptions } from '@/lib/queries';

export const Route = createFileRoute('/_authenticated/analytics')({
  component: AnalyticsPage,
});

function AnalyticsPage() {
  const { t } = useTranslation();
  const { data, isLoading, error } = useQuery(analyticsQueryOptions);
  const analytics = data?.analytics;
  const [range, setRange] = useState<AnalyticsRange>('all');
  // Memoized so range-slices keep their identity across renders unrelated to the range.
  const { portfolioValue, portfolioEvents, grailListCost, wearsByMonth } = useMemo(() => {
    if (!analytics) {
      return { portfolioValue: [], portfolioEvents: [], grailListCost: [], wearsByMonth: [] };
    }
    const start = rangeStart(range);
    return {
      portfolioValue: inRange(analytics.portfolioValue, start),
      portfolioEvents: inRange(analytics.portfolioEvents, start),
      grailListCost: inRange(analytics.grailListCost, start),
      wearsByMonth: monthsInRange(analytics.wearsByMonth, start),
    };
  }, [analytics, range]);
  // A range that cuts everything out says so, rather than claiming nothing was ever recorded.
  const emptyFor = (all: unknown[], original: string) =>
    range !== 'all' && all.length > 0 ? t('analytics.range.empty') : original;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-heading text-4xl font-semibold tracking-tight">
          {t('analytics.title')}
        </h1>
        <p className="text-muted-foreground">{t('analytics.description')}</p>
      </div>

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error.message}
        </p>
      ) : null}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-32 w-full rounded-2xl lg:col-span-2" />
          <Skeleton className="h-80 w-full rounded-2xl lg:col-span-2" />
          <Skeleton className="h-72 w-full rounded-2xl" />
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      ) : null}

      {analytics ? <KpiRow analytics={analytics} /> : null}

      {analytics ? (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <SegmentedControl
            size="sm"
            label={t('analytics.range.label')}
            value={range}
            options={ANALYTICS_RANGES.map((value) => ({
              value,
              label: t(`analytics.range.${value}`),
            }))}
            onChange={setRange}
          />
          <p className="text-xs text-muted-foreground">{t('analytics.range.applies')}</p>
        </div>
      ) : null}

      {analytics ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard
            className="lg:col-span-2"
            title={t('analytics.value.title')}
            description={t('analytics.value.description')}
            emptyMessage={emptyFor(analytics.portfolioValue, t('analytics.value.empty'))}
            isEmpty={portfolioValue.length === 0}
            footnote={
              analytics.trackedPairs < analytics.totalPairs
                ? t('analytics.value.footnote', {
                    tracked: analytics.trackedPairs,
                    total: analytics.totalPairs,
                  })
                : undefined
            }
          >
            <PortfolioValueChart data={portfolioValue} events={portfolioEvents} />
          </ChartCard>

          <ChartCard
            className="lg:col-span-2"
            title={t('analytics.grailCost.title')}
            description={t('analytics.grailCost.description')}
            emptyMessage={emptyFor(analytics.grailListCost, t('analytics.grailCost.empty'))}
            isEmpty={grailListCost.length === 0}
            footnote={
              analytics.trackedGrails < analytics.totalGrails
                ? t('analytics.grailCost.footnote', {
                    tracked: analytics.trackedGrails,
                    total: analytics.totalGrails,
                  })
                : undefined
            }
          >
            <GrailListCostChart data={grailListCost} />
          </ChartCard>

          <ChartCard
            className="lg:col-span-2"
            title={t('analytics.realized.title')}
            description={t('analytics.realized.description')}
            emptyMessage={t('analytics.realized.empty')}
            isEmpty={analytics.realized.soldCount === 0}
          >
            <RealizedGains realized={analytics.realized} />
          </ChartCard>

          {/* Two columns of different heights rather than rows, so a short card never sits beside a
              tall one with empty space under it. Left: wears and condition. Right: counts. */}
          <div className="grid gap-4 lg:col-span-2 lg:grid-cols-2 lg:items-start">
            <div className="min-w-0 space-y-4">
              <ChartCard
                title={t('analytics.wearsPerMonth.title')}
                description={
                  range === 'all'
                    ? t('analytics.wearsPerMonth.description')
                    : t('analytics.wearsPerMonth.descriptionRange')
                }
                emptyMessage={t('analytics.wearsPerMonth.empty')}
                isEmpty={wearsByMonth.every((point) => point.count === 0)}
              >
                <WearsChart data={wearsByMonth} />
              </ChartCard>

              <ChartCard
                title={t('analytics.mostWorn.title')}
                description={t('analytics.mostWorn.description')}
                emptyMessage={t('analytics.mostWorn.empty')}
                isEmpty={analytics.mostWorn.length === 0}
              >
                <MostWornList entries={analytics.mostWorn} />
              </ChartCard>

              <ChartCard
                title={t('analytics.costPerWear.title')}
                description={t('analytics.costPerWear.description')}
                emptyMessage={t('analytics.costPerWear.empty')}
                isEmpty={analytics.costPerWear.best.length === 0}
              >
                <CostPerWearCard summary={analytics.costPerWear} />
              </ChartCard>

              <ChartCard
                title={t('analytics.byCondition.title')}
                description={t('analytics.byCondition.description')}
                emptyMessage={t('analytics.byCondition.empty')}
                isEmpty={analytics.conditions.length === 0}
              >
                <ConditionChart data={analytics.conditions} />
              </ChartCard>
            </div>

            <div className="min-w-0 space-y-4">
              <ChartCard
                title={t('analytics.byBrand.title')}
                description={t('analytics.byBrand.description')}
                emptyMessage={t('analytics.byBrand.empty')}
                isEmpty={analytics.brands.length === 0}
              >
                <BrandChart data={analytics.brands} />
              </ChartCard>

              <ChartCard
                title={t('analytics.bySize.title')}
                description={t('analytics.bySize.description')}
                emptyMessage={t('analytics.bySize.empty')}
                isEmpty={analytics.sizes.length === 0}
              >
                <SizeChart data={analytics.sizes} />
              </ChartCard>

              {/* Empty until a pair has a location. */}
              {analytics.locations.length > 0 ? (
                <ChartCard
                  title={t('analytics.byLocation.title')}
                  description={t('analytics.byLocation.description')}
                  emptyMessage={t('analytics.byLocation.empty')}
                  isEmpty={false}
                >
                  <LocationChart data={analytics.locations} />
                </ChartCard>
              ) : null}

              {/* Only with rep tracking on (the API sends null otherwise) and at least one rep. */}
              {analytics.authenticity && analytics.authenticity.replica > 0 ? (
                <ChartCard
                  title={t('analytics.byAuthenticity.title')}
                  description={t('analytics.byAuthenticity.description')}
                  emptyMessage={t('analytics.byAuthenticity.empty')}
                  isEmpty={false}
                >
                  <AuthenticityChart data={analytics.authenticity} />
                </ChartCard>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
