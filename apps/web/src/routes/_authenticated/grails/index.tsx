import type { WishlistPriority } from '@kixvault/shared';
import { useQuery } from '@tanstack/react-query';
import { createFileRoute, Link } from '@tanstack/react-router';
import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { EmptyState } from '@/components/collection/empty-state';
import { ListToolbar } from '@/components/collection/list-toolbar';
import { PairGrid } from '@/components/collection/pair-grid';
import { SneakerGridSkeleton } from '@/components/collection/sneaker-grid-skeleton';
import { PageHeader, PageSummary } from '@/components/layout/page-header';
import { buttonVariants } from '@/components/ui/button';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { WishlistCard } from '@/components/wishlist/wishlist-card';
import { WishlistTable } from '@/components/wishlist/wishlist-table';
import { useDebouncedValue } from '@/lib/hooks';
import { type WishlistItem, wishlistQueryOptions } from '@/lib/queries';
import { useStoredView } from '@/lib/use-stored-view';
import { compareWishlistPriority, getGrailPriceBounds } from '@/lib/wishlist';

export const Route = createFileRoute('/_authenticated/grails/')({
  component: GrailsPage,
});

const DEBOUNCE_DELAY = 300;
const VIEW_STORAGE_KEY = 'kixvault:grails-view';
const DEFAULT_SORT = 'priority';
const SORT_OPTIONS = [
  'priority',
  'created_at_desc',
  'created_at_asc',
  'brand_asc',
  'price_desc',
  'price_asc',
] as const;
const PRIORITY_FILTERS = ['all', 'high', 'medium', 'low'] as const;

type PriorityFilter = 'all' | WishlistPriority;

/** The price a grail is ranked by: its size's market price, else the cheapest size. */
function sortPrice(item: WishlistItem): number | null {
  return getGrailPriceBounds(item)?.low ?? null;
}

function matchesSearch(item: WishlistItem, query: string): boolean {
  const haystack = [item.brand, item.model, item.colorway, item.nickname, item.sku, item.notes]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return query
    .toLowerCase()
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

function sortItems(items: WishlistItem[], sortKey: string): WishlistItem[] {
  const byNewest = (a: WishlistItem, b: WishlistItem) => b.createdAt.localeCompare(a.createdAt);

  return [...items].sort((a, b) => {
    switch (sortKey) {
      case 'created_at_desc':
        return byNewest(a, b);
      case 'created_at_asc':
        return -byNewest(a, b);
      case 'brand_asc':
        return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`) || byNewest(a, b);
      case 'price_desc':
      case 'price_asc': {
        const priceA = sortPrice(a);
        const priceB = sortPrice(b);

        // Grails without a price always sink to the bottom.
        if (priceA == null || priceB == null) {
          return priceA == null && priceB == null ? byNewest(a, b) : priceA == null ? 1 : -1;
        }

        return (sortKey === 'price_desc' ? priceB - priceA : priceA - priceB) || byNewest(a, b);
      }
      default:
        return compareWishlistPriority(a.priority, b.priority) || byNewest(a, b);
    }
  });
}

function GrailsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState<PriorityFilter>('all');
  const [sortKey, setSortKey] = useState<string>(DEFAULT_SORT);
  const [view, changeView] = useStoredView(VIEW_STORAGE_KEY);
  const { data, isLoading, error } = useQuery(wishlistQueryOptions);
  const debouncedSearch = useDebouncedValue(search.trim(), DEBOUNCE_DELAY);

  const items = data?.items ?? [];
  const highCount = items.filter((item) => item.priority === 'high').length;
  const hasItems = !isLoading && !error && items.length > 0;

  const visible = useMemo(() => {
    const filtered = (data?.items ?? []).filter(
      (item) =>
        (priority === 'all' || item.priority === priority) &&
        (!debouncedSearch || matchesSearch(item, debouncedSearch)),
    );

    return sortItems(filtered, sortKey);
  }, [data, priority, debouncedSearch, sortKey]);

  const hasActiveFilters = Boolean(debouncedSearch || priority !== 'all');
  const hasCustomView = hasActiveFilters || sortKey !== DEFAULT_SORT;

  function clearFilters() {
    setSearch('');
    setPriority('all');
    setSortKey(DEFAULT_SORT);
  }

  const countLabel = hasActiveFilters
    ? t('grails.countOf', { shown: visible.length, count: items.length })
    : t('grails.count', { count: visible.length });

  return (
    <div className="space-y-10">
      <h1 className="sr-only">{t('grails.pageTitle')}</h1>

      <PageHeader
        actions={
          hasItems ? (
            <Link to="/grails/new" className={buttonVariants({ size: 'lg' })}>
              <Plus aria-hidden />
              {t('grails.add')}
            </Link>
          ) : null
        }
      >
        {hasItems ? (
          <PageSummary>
            <Trans
              i18nKey={highCount > 0 ? 'grails.summaryHigh' : 'grails.summary'}
              count={items.length}
              values={{ high: highCount }}
              components={{ strong: <strong className="font-semibold text-foreground" /> }}
            />
          </PageSummary>
        ) : (
          <PageSummary>{t('grails.tagline')}</PageSummary>
        )}
      </PageHeader>

      {hasItems ? (
        <section className="space-y-6" aria-label={t('grails.listLabel')}>
          <ListToolbar
            idPrefix="grails"
            searchLabel={t('grails.searchLabel')}
            searchPlaceholder={t('grails.searchPlaceholder')}
            search={search}
            onSearchChange={setSearch}
            sort={{
              label: t('grails.sortLabel'),
              value: sortKey,
              onChange: setSortKey,
              options: SORT_OPTIONS.map((option) => ({
                value: option,
                label: t(`grails.sort.${option}`),
              })),
            }}
            view={view}
            onViewChange={changeView}
            countLabel={countLabel}
            canReset={hasCustomView}
            onReset={clearFilters}
            filters={
              <SegmentedControl
                size="sm"
                label={t('grails.priorityLabel')}
                value={priority}
                onChange={setPriority}
                options={PRIORITY_FILTERS.map((value) => ({
                  value,
                  label: t(`grails.priorityFilter.${value}`),
                }))}
              />
            }
          />

          {visible.length === 0 ? (
            <EmptyState
              title={t('grails.noMatches.title')}
              description={t('grails.noMatches.description')}
              onClearFilters={clearFilters}
            />
          ) : null}

          {visible.length > 0 && view === 'list' ? <WishlistTable items={visible} /> : null}

          {visible.length > 0 && view === 'grid' ? (
            <PairGrid>
              {visible.map((item) => (
                <li key={item.id}>
                  <WishlistCard item={item} />
                </li>
              ))}
            </PairGrid>
          ) : null}
        </section>
      ) : null}

      {isLoading ? <SneakerGridSkeleton /> : null}

      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {t('grails.loadFailed')}
        </p>
      ) : null}

      {!isLoading && !error && items.length === 0 ? (
        <EmptyState
          title={t('grails.empty.title')}
          description={t('grails.empty.description')}
          actionLabel={t('grails.empty.action')}
          actionTo="/grails/new"
        />
      ) : null}
    </div>
  );
}
