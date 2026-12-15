import { z } from 'zod';

/** Bump when the stored data changes shape. The job rebuilds rows saved with an older version. */
export const MONTHLY_SUMMARY_VERSION = 2;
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
    /** Value of the pairs in the vault at the start of the month (the end of the day before). */
    start: nullableUsd.default(null),
    /** Value of the pairs in the vault at the end of the month. */
    end: nullableUsd,
    /** Price change of pairs in the vault for the whole month. */
    heldChange: nullableUsd,
    /** `heldChange` as a share of those pairs' value at the start of the month. */
    heldChangeFraction: z.number().nullable().default(null),
    /** End-of-month value of pairs added in the month and still in the vault. */
    addedValue: nullableUsd,
    /** Value of pairs retired in the month, on the day they left. */
    retiredValue: nullableUsd,
    /** Start-of-month value of the pairs that were in the vault then and left during the month. */
    retiredStartValue: nullableUsd.default(null),
  }),
  added: z.array(summaryPairSchema),
  retired: z.array(summaryPairSchema),
  wears: z.number().int().min(0),
  /** Number of different pairs worn. */
  pairsWorn: z.number().int().min(0),
  /** Pairs that were in the vault at some point in the month. */
  pairsInVault: z.number().int().min(0).default(0),
  /** Wears in the month before, or null when no pair was in the vault then. */
  previousWears: z.number().int().min(0).nullable().default(null),
  /** Wears per day; the first item is the 1st. Empty in summaries saved before version 2. */
  dailyWears: z.array(z.number().int().min(0)).max(31).default([]) /** Most worn first. */,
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
  summary: Pick<
    MonthlySummaryData,
    'marketValue' | 'wears' | 'pairsWorn' | 'pairsInVault' | 'previousWears' | 'dailyWears'
  > & {
    added: MonthlySummaryPair[];
    retired: MonthlySummaryPair[];
    mostWorn: Array<MonthlySummaryPair & { count: number }>;
  };
};
