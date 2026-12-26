import {
  type LocationFilter as LocationFilterValue,
  NO_LOCATION_FILTER,
  type SneakerAuthenticityFilter,
  type SneakerCondition,
  sneakerAuthenticityFilters,
  sneakerConditions,
} from '@kixvault/shared';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CollectionSummary } from '@/components/collection/collection-summary';
import { EmptyState } from '@/components/collection/empty-state';
import { ListToolbar } from '@/components/collection/list-toolbar';
import { PairGrid } from '@/components/collection/pair-grid';
import { SneakerGridSkeleton } from '@/components/collection/sneaker-grid-skeleton';
import { SneakerTable, SneakerTableSkeleton } from '@/components/collection/sneaker-table';
import { LocationFilter } from '@/components/locations/location-filter';
import { SneakerCard } from '@/components/sneakers/sneaker-card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useDebouncedValue } from '@/lib/hooks';
import {
  locationsQueryOptions,
  type Sneaker,
  sessionQueryOptions,
  sneakersQueryOptions,
  statsQueryOptions,
} from '@/lib/queries';
import { useStoredView } from '@/lib/use-stored-view';
import { formatCondition } from '@/lib/utils';

const DEBOUNCE_DELAY = 300;

const DEFAULT_SORT = 'created_at:desc';

const SORT_OPTIONS = [
  'created_at:desc',
  'created_at:asc',
  'purchase_price:desc',
  'purchase_price:asc',
  'brand:asc',
  'brand:desc',
  'wear_count:desc',
  'wear_count:asc',
] as const;

/** Select items cannot have an empty value, so "no filter" gets a sentinel. */
const ALL_CONDITIONS = 'all';

const VIEW_STORAGE_KEY = 'kixvault:collection-view';

type SneakerConditionFilter = SneakerCondition | '';

export const Route = createFileRoute('/_authenticated/')({
  component: CollectionPage,
});

function CollectionPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [condition, setCondition] = useState<SneakerConditionFilter>('');
  const [authenticity, setAuthenticity] = useState<SneakerAuthenticityFilter>('all');
  const { data: session } = useQuery(sessionQueryOptions);
  const replicasEnabled = session?.user?.replicasEnabled ?? false;
  // The filter is hidden with rep tracking off, so it must not keep narrowing the list.
  const activeAuthenticity = replicasEnabled ? authenticity : 'all';
  const [location, setLocation] = useState<LocationFilterValue>();
  const { data: locationsData } = useQuery(locationsQueryOptions);
  const locations = locationsData?.locations ?? [];
  // The filter is hidden without locations, and a location can be deleted in another tab.
  const activeLocation =
    locations.some(({ id }) => id === location) ||
    (location === NO_LOCATION_FILTER && locations.length > 0)
      ? location
      : undefined;
  const [sortKey, setSortKey] = useState<string>(DEFAULT_SORT);
  const [view, changeView] = useStoredView(VIEW_STORAGE_KEY);

  const debouncedSearch = useDebouncedValue(search.trim(), DEBOUNCE_DELAY);

  const filters = useMemo(() => {
    const [sort, order] = sortKey.split(':');

    return {
      search: debouncedSearch || undefined,
      condition: condition || undefined,
      authenticity: activeAuthenticity === 'all' ? undefined : activeAuthenticity,
      location: activeLocation,
      sort,
      order,
    };
  }, [debouncedSearch, condition, activeAuthenticity, activeLocation, sortKey]);

  const hasActiveFilters = Boolean(
    debouncedSearch || condition || activeAuthenticity !== 'all' || activeLocation,
  );
  const hasCustomView = hasActiveFilters || sortKey !== DEFAULT_SORT;

  const { data: sneakersData, isLoading, error } = useQuery(sneakersQueryOptions(filters));
  const { data: statsData, isLoading: statsLoading } = useQuery(statsQueryOptions);

  const sneakers = (sneakersData?.sneakers ?? []) as Sneaker[];
  const totalCount = statsData?.stats.count ?? 0;

  function clearFilters() {
    setSearch('');
    setCondition('');
    setAuthenticity('all');
    setLocation(undefined);
    setSortKey(DEFAULT_SORT);
  }

  const countLabel = isLoading
    ? ''
    : hasActiveFilters && totalCount > 0
      ? t('collection.countOf', { shown: sneakers.length, count: totalCount })
      : t('collection.pairCount', { count: sneakers.length });

  const conditionOptions: { value: string; label: string }[] = [
    { value: ALL_CONDITIONS, label: t('collection.allConditions') },
    ...sneakerConditions.map((value) => ({ value, label: formatCondition(value) })),
  ];

  return (
    <div className="space-y-6">
      <h1 className="sr-only">{t('collection.pageTitle')}</h1>

      <CollectionSummary
        count={statsData?.stats.count}
        totalSpend={statsData?.stats.totalSpend}
        avgSpend={statsData?.stats.avgSpend}
        totalMarketValue={statsData?.stats.totalMarketValue}
        totalGainLoss={statsData?.stats.totalGainLoss}
        manualValueCount={statsData?.stats.manualValueCount}
        manualValueTotal={statsData?.stats.manualValueTotal}
        replicaCount={statsData?.stats.replicaCount}
        isLoading={statsLoading}
      />

      <section className="space-y-5" aria-label={t('collection.pairsLabel')}>
        <ListToolbar
          idPrefix="collection"
          searchLabel={t('collection.searchLabel')}
          searchPlaceholder={t('collection.searchPlaceholder')}
          search={search}
          onSearchChange={setSearch}
          sort={{
            label: t('collection.sortLabel'),
            value: sortKey,
            onChange: setSortKey,
            options: SORT_OPTIONS.map((option) => ({
              value: option,
              label: t(`collection.sort.${option.replace(':', '_')}`),
            })),
          }}
          view={view}
          onViewChange={changeView}
          countLabel={countLabel}
          canReset={hasCustomView}
          onReset={clearFilters}
          filters={
            <>
              <div className="min-w-32 flex-1 sm:w-48 sm:flex-none">
                <Label htmlFor="condition-filter" className="sr-only">
                  {t('collection.conditionLegend')}
                </Label>
                <Select
                  value={condition || ALL_CONDITIONS}
                  onValueChange={(value) =>
                    setCondition(value === ALL_CONDITIONS ? '' : (value as SneakerCondition))
                  }
                >
                  <SelectTrigger id="condition-filter" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {conditionOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {locations.length > 0 ? (
                <LocationFilter
                  locations={locations}
                  value={activeLocation}
                  onChange={setLocation}
                />
              ) : null}

              {replicasEnabled ? (
                <div className="min-w-32 flex-1 sm:w-44 sm:flex-none">
                  <Label htmlFor="authenticity-filter" className="sr-only">
                    {t('collection.authenticityLabel')}
                  </Label>
                  <Select
                    value={authenticity}
                    onValueChange={(value) => setAuthenticity(value as SneakerAuthenticityFilter)}
                  >
                    <SelectTrigger id="authenticity-filter" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {sneakerAuthenticityFilters.map((value) => (
                        <SelectItem key={value} value={value}>
                          {t(`collection.authenticity.${value}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </>
          }
        />

        {error ? <p className="text-sm text-destructive">{error.message}</p> : null}

        {isLoading && view === 'grid' ? <SneakerGridSkeleton /> : null}
        {isLoading && view === 'list' ? <SneakerTableSkeleton /> : null}

        {!isLoading && sneakers.length === 0 && totalCount === 0 ? (
          <EmptyState
            title={t('collection.empty.title')}
            description={t('collection.empty.description')}
            actionLabel={t('collection.empty.action')}
            actionTo="/sneakers/new"
            steps={[
              t('collection.empty.steps.add'),
              t('collection.empty.steps.wear'),
              t('collection.empty.steps.track'),
            ]}
          />
        ) : null}

        {!isLoading && sneakers.length === 0 && totalCount > 0 ? (
          <EmptyState
            title={t('collection.noMatches.title')}
            description={t('collection.noMatches.description')}
            onClearFilters={clearFilters}
          />
        ) : null}

        {!isLoading && sneakers.length > 0 && view === 'list' ? (
          <SneakerTable sneakers={sneakers} sortField={sortKey.split(':')[0]} />
        ) : null}

        {!isLoading && sneakers.length > 0 && view === 'grid' ? (
          <PairGrid>
            {sneakers.map((sneaker) => (
              <li key={sneaker.id}>
                <SneakerCard sneaker={sneaker} sortField={sortKey.split(':')[0]} />
              </li>
            ))}
          </PairGrid>
        ) : null}
      </section>
    </div>
  );
}
