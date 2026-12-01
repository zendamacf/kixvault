import { z } from 'zod';

/** Bump when the stored data changes shape, so old rows can be rebuilt. */
export const MONTHLY_SUMMARY_VERSION = 1;
export const MONTHLY_SUMMARY_MOST_WORN_LIMIT = 5;

/** `YYYY-MM`. */
export const summaryMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);

const summaryPairSchema = z.object({
  sneakerId: z.string().uuid(),
  /** Brand and model when the summary was made, so deleted pairs still have a name. */
  label: z.string(),
});

const nullableUsd = z.number().nullable();

/** Stored in `monthly_summaries.data`. All money is USD. */
export const monthlySummaryDataSchema = z.object({
  marketValue: z.object({
    /** Value of the pairs in the vault at the end of the month. */
    end: nullableUsd,
    /** Price change of pairs in the vault for the whole month. */
    heldChange: nullableUsd,
    /** End-of-month value of pairs added in the month and still in the vault. */
    addedValue: nullableUsd,
    /** Value of pairs retired in the month, on the day they left. */
    retiredValue: nullableUsd,
  }),
  added: z.array(summaryPairSchema),
  retired: z.array(summaryPairSchema),
  wears: z.number().int().min(0),
  /** Number of different pairs worn. */
  pairsWorn: z.number().int().min(0),
  /** Most worn first. */
  mostWorn: z
    .array(summaryPairSchema.extend({ count: z.number().int().positive() }))
    .max(MONTHLY_SUMMARY_MOST_WORN_LIMIT),
});

export const summaryMonthParamSchema = z.object({ month: summaryMonthSchema });

export type MonthlySummaryData = z.infer<typeof monthlySummaryDataSchema>;

/** A pair in a summary response, with its current image. */
export type MonthlySummaryPair = {
  sneakerId: string;
  label: string;
  imageUrl: string | null;
  /** False when the pair was deleted, so the web shows it without a link. */
  available: boolean;
};

export type MonthlySummaryResponse = {
  month: string;
  /** Nearest earlier and later months with a summary, or null. */
  previousMonth: string | null;
  nextMonth: string | null;
  summary: Pick<MonthlySummaryData, 'marketValue' | 'wears' | 'pairsWorn'> & {
    added: MonthlySummaryPair[];
    retired: MonthlySummaryPair[];
    mostWorn: Array<MonthlySummaryPair & { count: number }>;
  };
};
