import { z } from 'zod';
import { sizeSystems, sneakerConditions } from '../types';

export const portfolioValuePointSchema = z.object({
  date: z.string(),
  value: z.number(),
  /** Number of pairs with a known market price on this date. */
  pairs: z.number(),
});

export const portfolioEventPairSchema = z.object({
  model: z.string(),
  /** The colorway or nickname that tells pairs of one model apart. */
  colorway: z.string().nullable(),
});

export const portfolioEventSchema = z.object({
  /** `YYYY-MM-DD` */
  date: z.string(),
  /** `added` when pairs entered the collection, `removed` when they left it. */
  type: z.enum(['added', 'removed']),
  /** The pairs behind a step in the value line. */
  pairs: z.array(portfolioEventPairSchema),
});

export const grailListCostPointSchema = z.object({
  date: z.string(),
  /** Total for grails with a size, whose price is known, in USD. Null when none has a price. */
  confirmed: z.number().nullable(),
  /** `confirmed` plus every grail without a size bought in its cheapest size. */
  low: z.number(),
  /** `confirmed` plus every grail without a size bought in its priciest size. */
  high: z.number(),
});

export const wearsByMonthPointSchema = z.object({
  /** Month as `YYYY-MM`. */
  month: z.string(),
  count: z.number(),
});

export const mostWornEntrySchema = z.object({
  sneakerId: z.string(),
  name: z.string(),
  count: z.number(),
});

export const brandBreakdownEntrySchema = z.object({
  label: z.string(),
  count: z.number(),
});

export const conditionBreakdownEntrySchema = z.object({
  condition: z.enum(sneakerConditions),
  count: z.number(),
});

export const sizeBreakdownEntrySchema = z.object({
  /** Null for the "Other" group of sizes past the limit. */
  size: z.string().nullable(),
  sizeSystem: z.enum(sizeSystems).nullable(),
  count: z.number(),
});

export const locationBreakdownEntrySchema = z.object({
  /** `none` is for pairs without a location, and `other` groups the locations past the limit. */
  type: z.enum(['location', 'other', 'none']),
  /** Only set for a `location`. */
  name: z.string().nullable(),
  count: z.number(),
});

export const realizedSaleSchema = z.object({
  sneakerId: z.string(),
  name: z.string(),
  departedOn: z.string(),
  salePrice: z.number(),
  purchasePrice: z.number().nullable(),
  /** Sale price minus purchase price. Null when the purchase price is unknown. */
  gainLoss: z.number().nullable(),
});

export const realizedSchema = z.object({
  /** Sum of gain or loss over sold pairs with a known purchase price. Null when there are none. */
  totalGainLoss: z.number().nullable(),
  soldCount: z.number(),
  /** Sold pairs, most recent sale first. */
  sales: z.array(realizedSaleSchema),
});

export const costPerWearEntrySchema = z.object({
  sneakerId: z.string(),
  name: z.string(),
  wearCount: z.number(),
  purchasePrice: z.number(),
  costPerWear: z.number(),
});

export const costPerWearSchema = z.object({
  /** Total paid divided by total wears across the ranked pairs. Null when there are none. */
  average: z.number().nullable(),
  /** Pairs with the lowest cost per wear first. */
  best: z.array(costPerWearEntrySchema),
  /** Pairs with the highest cost per wear first. */
  worst: z.array(costPerWearEntrySchema),
});

export const authenticityBreakdownSchema = z.object({
  authentic: z.number(),
  replica: z.number(),
});

export const analyticsSchema = z.object({
  portfolioValue: z.array(portfolioValuePointSchema),
  /** Pairs added to or removed from the value line, by date. */
  portfolioEvents: z.array(portfolioEventSchema),
  /** Pairs that can appear in the portfolio chart (catalog-linked). */
  trackedPairs: z.number(),
  totalPairs: z.number(),
  grailListCost: z.array(grailListCostPointSchema),
  /** Grails that can appear in the grail chart (catalog-linked). */
  trackedGrails: z.number(),
  totalGrails: z.number(),
  wearsByMonth: z.array(wearsByMonthPointSchema),
  mostWorn: z.array(mostWornEntrySchema),
  brands: z.array(brandBreakdownEntrySchema),
  conditions: z.array(conditionBreakdownEntrySchema),
  sizes: z.array(sizeBreakdownEntrySchema),
  /** Empty when no pair in the vault has a location. */
  locations: z.array(locationBreakdownEntrySchema),
  realized: realizedSchema,
  costPerWear: costPerWearSchema,
  /** Pairs in the vault by authenticity. Null when the owner has rep tracking off. */
  authenticity: authenticityBreakdownSchema.nullable(),
});

export type PortfolioValuePoint = z.infer<typeof portfolioValuePointSchema>;
export type PortfolioEventPair = z.infer<typeof portfolioEventPairSchema>;
export type PortfolioEvent = z.infer<typeof portfolioEventSchema>;
export type GrailListCostPoint = z.infer<typeof grailListCostPointSchema>;
export type WearsByMonthPoint = z.infer<typeof wearsByMonthPointSchema>;
export type MostWornEntry = z.infer<typeof mostWornEntrySchema>;
export type BrandBreakdownEntry = z.infer<typeof brandBreakdownEntrySchema>;
export type ConditionBreakdownEntry = z.infer<typeof conditionBreakdownEntrySchema>;
export type SizeBreakdownEntry = z.infer<typeof sizeBreakdownEntrySchema>;
export type LocationBreakdownEntry = z.infer<typeof locationBreakdownEntrySchema>;
export type RealizedSale = z.infer<typeof realizedSaleSchema>;
export type RealizedSummary = z.infer<typeof realizedSchema>;
export type CostPerWearEntry = z.infer<typeof costPerWearEntrySchema>;
export type CostPerWearSummary = z.infer<typeof costPerWearSchema>;
export type AuthenticityBreakdown = z.infer<typeof authenticityBreakdownSchema>;
export type Analytics = z.infer<typeof analyticsSchema>;
