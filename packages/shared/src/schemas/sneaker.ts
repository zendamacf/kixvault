import { z } from 'zod';
import { departureTypes, sizeSystems, sneakerConditions } from '../types';
import { catalogSources } from './catalog';
import { locationFilterSchema, locationIdField } from './location';
import { isWearDateAllowed } from './wear';

export const sneakerImageUrlSchema = z.string().trim().url().max(2000);

export const sneakerPrimaryImageSchema = z.object({
  id: z.string().uuid(),
  url: sneakerImageUrlSchema,
});

const dateField = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value), {
    message: 'Expected YYYY-MM-DD',
  });

const sneakerCatalogFields = {
  sku: z.string().trim().max(50).optional().nullable(),
  primaryImage: sneakerImageUrlSchema.optional().nullable(),
  catalogSource: z.enum(catalogSources).optional().nullable(),
  catalogId: z.string().trim().max(200).optional().nullable(),
  nickname: z.string().trim().max(100).optional().nullable(),
  releaseDate: dateField,
  description: z.string().trim().max(5000).optional().nullable(),
} as const;

/** An optional amount from a form or JSON: an empty string counts as omitted, `null` clears it. */
function optionalAmountField<T extends z.ZodType>(amount: T) {
  return z.preprocess((value) => (value === '' ? undefined : value), amount.optional().nullable());
}

const optionalNumericField = optionalAmountField(z.coerce.number().nonnegative());

/**
 * Omitted means unchanged on update, and on create men's (or, from the catalog, what the
 * product's sizes suggest). No default, so a PATCH never resets it.
 */
export const sizeSystemField = z.enum(sizeSystems).optional();

/**
 * A rep and its factory batch. The API only accepts these when the owner turned on
 * replica tracking, and stores no batch for a pair that is not a rep.
 */
const sneakerReplicaFields = {
  isReplica: z.boolean().optional(),
  replicaBatch: z.string().trim().max(50).optional().nullable(),
} as const;

export const createSneakerSchema = z.object({
  brand: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  colorway: z.string().trim().max(100).optional().nullable(),
  size: z.coerce.number().positive().max(99),
  sizeSystem: sizeSystemField,
  condition: z.enum(sneakerConditions),
  purchasePrice: optionalNumericField,
  purchaseDate: dateField,
  notes: z.string().trim().max(2000).optional().nullable(),
  locationId: locationIdField,
  ...sneakerCatalogFields,
  ...sneakerReplicaFields,
});

export const updateSneakerSchema = createSneakerSchema.partial().extend({
  /** The owner's own value in USD, used when the catalog has no market price. Set when editing. */
  manualMarketValue: optionalAmountField(z.coerce.number().positive()),
});

export const createSneakerFromCatalogSchema = z.object({
  catalogSource: z.enum(catalogSources),
  catalogId: z.string().trim().min(1).max(200),
  size: z.coerce.number().positive().max(99),
  sizeSystem: sizeSystemField,
  condition: z.enum(sneakerConditions),
  purchasePrice: optionalNumericField,
  purchaseDate: dateField,
  notes: z.string().trim().max(2000).optional().nullable(),
  locationId: locationIdField,
  ...sneakerReplicaFields,
});

/** Departure types that can carry a sale price. */
export const departureTypesWithSalePrice = ['sold', 'traded'] as const;

export function departureAllowsSalePrice(type: (typeof departureTypes)[number]): boolean {
  return (departureTypesWithSalePrice as readonly string[]).includes(type);
}

const requiredDateField = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), 'Invalid date')
  .refine((value) => isWearDateAllowed(value), 'Date cannot be in the future');

export const retireSneakerSchema = z
  .object({
    departureType: z.enum(departureTypes),
    departedOn: requiredDateField,
    salePrice: optionalNumericField,
    notes: z.string().trim().max(2000).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.departureType === 'sold' && value.salePrice == null) {
      ctx.addIssue({
        code: 'custom',
        path: ['salePrice'],
        message: 'Sale price is required for sold pairs',
      });
    }

    if (value.salePrice != null && !departureAllowsSalePrice(value.departureType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['salePrice'],
        message: 'Sale price is only allowed for sold and traded pairs',
      });
    }
  });

/** Selling or trading a counterfeit is illegal in most places, so KixVault does not record it. */
export function departureAllowedForReplica(type: (typeof departureTypes)[number]): boolean {
  return type !== 'sold' && type !== 'traded';
}

export const sneakerAuthenticityFilters = ['all', 'authentic', 'replica'] as const;

export const sneakerStatuses = ['active', 'retired', 'all'] as const;

export const listSneakersQuerySchema = z.object({
  search: z.string().trim().min(1).max(100).optional(),
  condition: z.enum(sneakerConditions).optional(),
  /** Active pairs by default. Retired pairs have left the vault but keep their history. */
  status: z.enum(sneakerStatuses).default('active'),
  departureType: z.enum(departureTypes).optional(),
  /** All pairs by default. `replica` lists only reps, `authentic` only other pairs. */
  authenticity: z.enum(sneakerAuthenticityFilters).default('all'),
  /** A location id, or `none` for pairs without a location. */
  location: locationFilterSchema.optional(),
  sort: z
    .enum(['created_at', 'purchase_date', 'purchase_price', 'brand', 'departed_on', 'wear_count'])
    .default('created_at'),
  order: z.enum(['asc', 'desc']).default('desc'),
});

export const sneakerExportFormats = ['csv'] as const;

export const exportSneakersQuerySchema = z.object({
  format: z.enum(sneakerExportFormats).default('csv'),
});

export type CreateSneakerInput = z.infer<typeof createSneakerSchema>;
export type CreateSneakerFromCatalogInput = z.infer<typeof createSneakerFromCatalogSchema>;
export type RetireSneakerInput = z.infer<typeof retireSneakerSchema>;
export type SneakerAuthenticityFilter = (typeof sneakerAuthenticityFilters)[number];
export type SneakerStatus = (typeof sneakerStatuses)[number];
export type UpdateSneakerInput = z.infer<typeof updateSneakerSchema>;
export type ListSneakersQuery = z.infer<typeof listSneakersQuerySchema>;
