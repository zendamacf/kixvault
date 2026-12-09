import { z } from 'zod';
import { sizeSystems } from '../types';
import { catalogSearchResultSchema } from './catalog';

export const variantPriceSchema = z.object({
  /** A plain size such as "8" when `sizeSystem` is set; StockX's label ("5C") otherwise. */
  size: z.string(),
  sizeType: z.string().nullable(),
  /** Null for sizes a pair cannot be stored in, such as toddler ("5C"). */
  sizeSystem: z.enum(sizeSystems).nullable(),
  price: z.number(),
  variantId: z.string().nullable(),
});

export const catalogProductParamsSchema = z.object({
  catalogId: z.string().trim().min(1).max(200),
});

export const catalogProductDetailSchema = z.object({
  product: catalogSearchResultSchema,
  variantPrices: z.array(variantPriceSchema),
});

export type VariantPrice = z.infer<typeof variantPriceSchema>;
export type CatalogProductParams = z.infer<typeof catalogProductParamsSchema>;
export type CatalogProductDetail = z.infer<typeof catalogProductDetailSchema>;

/** Where a pair's market price came from: the catalog (StockX) or the owner's manual value. */
export const marketPriceSources = ['catalog', 'manual'] as const;
export type MarketPriceSource = (typeof marketPriceSources)[number];

export type SneakerPricingFields = {
  currentMarketPrice: number | null;
  pricedAt: string | null;
  marketPriceSource: MarketPriceSource | null;
  gainLoss: number | null;
};

/** Lowest to highest market price across all sizes of a product, in USD. */
export type PriceRange = {
  low: number;
  high: number;
};

/** Market data for a grail: one price when it has a size, else a range across sizes. */
export type GrailPricingFields = {
  currentMarketPrice: number | null;
  pricedAt: string | null;
  priceRange: PriceRange | null;
};

export const priceSnapshotEntrySchema = z.object({
  snapshotDate: z.string(),
  price: z.number(),
  currency: z.string(),
});

/** Lowest and highest snapshot across a product's sizes on one date, in USD. */
export const priceRangeEntrySchema = z.object({
  snapshotDate: z.string(),
  low: z.number(),
  high: z.number(),
});

export const sneakerPriceHistorySchema = z.object({
  history: z.array(priceSnapshotEntrySchema),
});

export const collectionStatsSchema = z.object({
  count: z.number(),
  totalSpend: z.number(),
  avgSpend: z.number(),
  totalMarketValue: z.number().nullable(),
  totalGainLoss: z.number().nullable(),
  /** Pairs in the totals priced by the owner's manual value, and their combined value. */
  manualValueCount: z.number(),
  manualValueTotal: z.number(),
});

export type PriceSnapshotEntry = z.infer<typeof priceSnapshotEntrySchema>;
export type PriceRangeEntry = z.infer<typeof priceRangeEntrySchema>;
export type SneakerPriceHistory = z.infer<typeof sneakerPriceHistorySchema>;
export type CollectionStats = z.infer<typeof collectionStatsSchema>;
