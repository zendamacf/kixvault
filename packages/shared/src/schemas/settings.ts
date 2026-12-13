import { z } from 'zod';
import { currencyCodeSchema } from '../currencies';
import { WEAR_REMINDER_MAX_DAYS, WEAR_REMINDER_MIN_DAYS } from './notification';

/** Each field is optional, but the request must change at least one setting. */
export const updateSettingsSchema = z
  .object({
    currency: currencyCodeSchema,
    wearRemindersEnabled: z.boolean(),
    wearReminderDays: z.number().int().min(WEAR_REMINDER_MIN_DAYS).max(WEAR_REMINDER_MAX_DAYS),
    monthlySummaryEnabled: z.boolean(),
    replicasEnabled: z.boolean(),
  })
  .partial()
  .refine((value) => Object.values(value).some((field) => field !== undefined), {
    message: 'At least one setting is required',
  });

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;

export const exchangeRatesResponseSchema = z.object({
  base: z.literal('USD'),
  /** Units of each currency per 1 USD. Always includes USD: 1. */
  rates: z.record(z.string(), z.number().positive()),
  updatedAt: z.string().nullable(),
});

export type ExchangeRatesResponse = z.infer<typeof exchangeRatesResponseSchema>;
