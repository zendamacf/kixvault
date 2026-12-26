import { z } from 'zod';

export const LOCATION_NAME_MAX_LENGTH = 100;

/** Used to create a location and to rename one. */
export const locationInputSchema = z.object({
  name: z.string().trim().min(1).max(LOCATION_NAME_MAX_LENGTH),
});

export const locationIdParamSchema = z.object({
  id: z.string().uuid(),
});

/** Where a pair is stored. Omitted means unchanged on update, and `null` clears it. */
export const locationIdField = z.string().uuid().optional().nullable();

/** The list filter value for pairs without a location. */
export const NO_LOCATION_FILTER = 'none';

export const locationFilterSchema = z.union([z.literal(NO_LOCATION_FILTER), z.string().uuid()]);

export type LocationInput = z.infer<typeof locationInputSchema>;
export type LocationFilter = z.infer<typeof locationFilterSchema>;
