import type {
  DepartureType,
  GrailPricingFields,
  LocationFilter,
  SizeSystem,
  SneakerAuthenticityFilter,
  SneakerCondition,
  SneakerPricingFields,
  SneakerStatus,
  WishlistPriority,
} from '@kixvault/shared';
import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { i18n } from '@/i18n';
import { api } from './api';

export type Location = {
  id: string;
  name: string;
};

export type Sneaker = SneakerPricingFields & {
  id: string;
  userId: string;
  brand: string;
  model: string;
  colorway: string | null;
  nickname: string | null;
  size: number;
  sizeSystem: SizeSystem;
  condition: SneakerCondition;
  purchasePrice: number | null;
  purchaseDate: string | null;
  notes: string | null;
  /** Where the pair is stored. Always null for a retired pair. */
  location: Location | null;
  sku: string | null;
  primaryImage: {
    id: string;
    url: string;
  } | null;
  catalogSource: string | null;
  catalogId: string | null;
  catalogUrl: string | null;
  releaseDate: string | null;
  description: string | null;
  /** The owner's own value in USD, shown in the edit form; the price in use is `currentMarketPrice`. */
  manualMarketValue: number | null;
  isReplica: boolean;
  replicaBatch: string | null;
  wearCount: number;
  /** Purchase price divided by wears. Null when unknown, never worn, or retired. */
  costPerWear: number | null;
  lastWornOn: string | null;
  suggestedCondition: SneakerCondition | null;
  /** Set when the pair left the vault. Null means it is still in the collection. */
  departureType: DepartureType | null;
  departedOn: string | null;
  salePrice: number | null;
  departureNotes: string | null;
  /** Sale price minus purchase price. Only for sold pairs with both prices known. */
  realizedGainLoss: number | null;
  createdAt: string;
  updatedAt: string;
};

export type AuthUser = {
  id: string;
  email: string;
  currency: string;
  wearRemindersEnabled: boolean;
  wearReminderDays: number;
  monthlySummaryEnabled: boolean;
  replicasEnabled: boolean;
};

export type WishlistItem = {
  id: string;
  userId: string;
  brand: string;
  model: string;
  colorway: string | null;
  targetSize: number | null;
  targetSizeSystem: SizeSystem;
  priority: WishlistPriority;
  notes: string | null;
  sku: string | null;
  catalogSource: string | null;
  catalogId: string | null;
  catalogUrl: string | null;
  nickname: string | null;
  releaseDate: string | null;
  description: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
} & GrailPricingFields;

export const sessionQueryOptions = queryOptions({
  queryKey: ['auth', 'me'],
  queryFn: async () => {
    const response = await api.api.auth.me.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadSession'));
    }

    return response.json();
  },
});

export const exchangeRatesQueryOptions = queryOptions({
  queryKey: ['settings', 'exchange-rates'],
  staleTime: 60 * 60 * 1000,
  queryFn: async () => {
    const response = await api.api.settings['exchange-rates'].$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadExchangeRates'));
    }

    return response.json();
  },
});

export const authConfigQueryOptions = queryOptions({
  queryKey: ['auth', 'config'],
  queryFn: async () => {
    const response = await api.api.auth.config.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadAuthConfig'));
    }

    return response.json();
  },
  staleTime: Number.POSITIVE_INFINITY,
});

export const statsQueryOptions = queryOptions({
  queryKey: ['stats'],
  queryFn: async () => {
    const response = await api.api.stats.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadStats'));
    }

    return response.json();
  },
});

export const analyticsQueryOptions = queryOptions({
  queryKey: ['stats', 'analytics'],
  queryFn: async () => {
    const response = await api.api.stats.analytics.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadAnalytics'));
    }

    return response.json();
  },
});

export const locationsQueryOptions = queryOptions({
  queryKey: ['locations'],
  queryFn: async () => {
    const response = await api.api.locations.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadLocations'));
    }

    return response.json();
  },
});

export function sneakersQueryOptions(filters: {
  search?: string;
  condition?: SneakerCondition;
  /** Active pairs by default. */
  status?: SneakerStatus;
  departureType?: DepartureType;
  /** All pairs by default. */
  authenticity?: SneakerAuthenticityFilter;
  /** A location id, or `none` for pairs without a location. */
  location?: LocationFilter;
  sort?: string;
  order?: string;
}) {
  return queryOptions({
    queryKey: ['sneakers', filters],
    // Keep the current grid on screen while a new search, filter, or sort loads.
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await api.api.sneakers.$get({
        query: {
          search: filters.search || undefined,
          condition: filters.condition,
          status: filters.status,
          departureType: filters.departureType,
          authenticity: filters.authenticity,
          location: filters.location,
          sort:
            (filters.sort as
              | 'created_at'
              | 'purchase_date'
              | 'purchase_price'
              | 'brand'
              | 'departed_on'
              | 'wear_count') ?? 'created_at',
          order: (filters.order as 'asc' | 'desc') ?? 'desc',
        },
      });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadSneakers'));
      }

      return response.json();
    },
  });
}

export function sneakerQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['sneakers', id],
    queryFn: async () => {
      const response = await api.api.sneakers[':id'].$get({
        param: { id },
      });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadSneaker'));
      }

      return response.json();
    },
  });
}

export const wishlistQueryOptions = queryOptions({
  queryKey: ['wishlist'],
  queryFn: async () => {
    const response = await api.api.wishlist.$get();

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadGrails'));
    }

    return response.json();
  },
});

export function wishlistItemQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['wishlist', id],
    queryFn: async () => {
      const response = await api.api.wishlist[':id'].$get({
        param: { id },
      });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadGrail'));
      }

      return response.json();
    },
    enabled: id.length > 0,
  });
}

export const auditEventsQueryOptions = queryOptions({
  queryKey: ['audit', 'events'],
  queryFn: async () => {
    const response = await api.api.audit.$get({
      query: {},
    });

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadActivity'));
    }

    return response.json();
  },
});

export function wishlistPriceHistoryQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['wishlist', id, 'price-history'],
    queryFn: async () => {
      const response = await api.api.wishlist[':id']['price-history'].$get({
        param: { id },
      });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadPriceHistory'));
      }

      return response.json();
    },
    enabled: id.length > 0,
  });
}

export function sneakerPriceHistoryQueryOptions(id: string) {
  return queryOptions({
    queryKey: ['sneakers', id, 'price-history'],
    queryFn: async () => {
      const response = await api.api.sneakers[':id']['price-history'].$get({
        param: { id },
      });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadPriceHistory'));
      }

      return response.json();
    },
    enabled: id.length > 0,
  });
}

export function wearsQueryOptions(range: { from: string; to: string }) {
  return queryOptions({
    queryKey: ['wears', range],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const response = await api.api.wears.$get({ query: range });

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadWears'));
      }

      return response.json();
    },
  });
}

/** The latest notifications and the unread count, polled so the bell badge stays current. */
export const notificationsQueryOptions = queryOptions({
  queryKey: ['notifications'],
  queryFn: async () => {
    const response = await api.api.notifications.$get({ query: {} });

    if (!response.ok) {
      throw new Error(i18n.t('errors.loadNotifications'));
    }

    return response.json();
  },
  refetchInterval: 60_000,
});

/** A saved monthly summary, or null when the month has none. */
export function summaryQueryOptions(month: string) {
  return queryOptions({
    queryKey: ['summaries', month],
    queryFn: async () => {
      const response = await api.api.summaries[':month'].$get({ param: { month } });

      if (response.status === 404) {
        return null;
      }

      if (!response.ok) {
        throw new Error(i18n.t('errors.loadSummary'));
      }

      return response.json();
    },
  });
}
