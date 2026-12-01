import {
  monthlySummaries,
  notifications,
  priceSnapshots,
  sneakers,
  sneakerWears,
  users,
} from '@kixvault/db';
import {
  MONTHLY_SUMMARY_MOST_WORN_LIMIT,
  MONTHLY_SUMMARY_VERSION,
  type MonthlySummaryData,
} from '@kixvault/shared';
import { and, eq, inArray, sql } from 'drizzle-orm';
import {
  type AnalyticsSnapshot,
  type AnalyticsSneaker,
  type AnalyticsWear,
  buildMostWorn,
  createPriceLookup,
} from './analytics';
import { db } from './db';

/** A pair with the dates the summary needs. All dates are `YYYY-MM-DD` (UTC). */
export type SummarySneaker = AnalyticsSneaker & {
  /** The day the pair was added to the vault. */
  addedOn: string;
};

/** `YYYY-MM` of a `YYYY-MM-DD` date or a Date (UTC). */
function toMonth(value: string | Date): string {
  return (typeof value === 'string' ? value : value.toISOString()).slice(0, 7);
}

function monthStart(month: string): string {
  return `${month}-01`;
}

function monthEnd(month: string): string {
  const [year, monthIndex] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthIndex, 0)).toISOString().slice(0, 10);
}

function dayBefore(date: string): string {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() - 1);
  return value.toISOString().slice(0, 10);
}

/** Months from `first` to `last`, both included. */
export function monthsBetween(first: string, last: string): string[] {
  const months: string[] = [];
  let [year, month] = first.split('-').map(Number);

  while (true) {
    const value = `${year}-${String(month).padStart(2, '0')}`;
    if (value > last) break;
    months.push(value);
    month += 1;
    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return months;
}

/** The month before the month of `now` (UTC). */
export function previousMonth(now: Date): string {
  return toMonth(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)));
}

function label(sneaker: SummarySneaker) {
  return { sneakerId: sneaker.id, label: `${sneaker.brand} ${sneaker.model}` };
}

/** Adds up prices, or returns null when no pair has one. */
function sumPrices(values: Array<number | null>): number | null {
  const known = values.filter((value): value is number => value !== null);
  return known.length > 0 ? known.reduce((sum, value) => sum + value, 0) : null;
}

/**
 * Summary of one month, or null when no pair was in the vault during the month.
 * A pair is in the vault from its `addedOn` day until the day before its `departedOn`.
 */
export function buildMonthlySummary(
  month: string,
  pairs: SummarySneaker[],
  wears: AnalyticsWear[],
  priceOn: (sneaker: AnalyticsSneaker, date: string) => number | null,
): MonthlySummaryData | null {
  const start = monthStart(month);
  const end = monthEnd(month);
  const before = dayBefore(start);

  const inVaultDuringMonth = pairs.filter(
    (pair) => pair.addedOn <= end && (!pair.departedOn || pair.departedOn >= start),
  );

  if (inVaultDuringMonth.length === 0) {
    return null;
  }

  const inVaultAtEnd = pairs.filter(
    (pair) => pair.addedOn <= end && (!pair.departedOn || pair.departedOn > end),
  );
  const held = inVaultAtEnd.filter((pair) => pair.addedOn < start);
  const added = pairs.filter((pair) => pair.addedOn >= start && pair.addedOn <= end);
  const retired = pairs.filter(
    (pair) => pair.departedOn && pair.departedOn >= start && pair.departedOn <= end,
  );

  const heldChanges = held.map((pair) => {
    const startPrice = priceOn(pair, before);
    const endPrice = priceOn(pair, end);
    return startPrice !== null && endPrice !== null ? endPrice - startPrice : null;
  });

  const monthWears = wears.filter((wear) => wear.wornOn >= start && wear.wornOn <= end);
  const pairsById = new Map(pairs.map((pair) => [pair.id, pair]));
  const mostWorn = buildMostWorn(monthWears, pairs, MONTHLY_SUMMARY_MOST_WORN_LIMIT).flatMap(
    (entry) => {
      const pair = pairsById.get(entry.sneakerId);
      return pair ? [{ ...label(pair), count: entry.count }] : [];
    },
  );

  return {
    marketValue: {
      end: sumPrices(inVaultAtEnd.map((pair) => priceOn(pair, end))),
      heldChange: sumPrices(heldChanges),
      addedValue: sumPrices(
        added.filter((pair) => inVaultAtEnd.includes(pair)).map((pair) => priceOn(pair, end)),
      ),
      retiredValue: sumPrices(
        retired.map((pair) => (pair.departedOn ? priceOn(pair, pair.departedOn) : null)),
      ),
    },
    added: added.map(label),
    retired: retired.map(label),
    wears: monthWears.length,
    pairsWorn: new Set(monthWears.map((wear) => wear.sneakerId)).size,
    mostWorn,
  };
}

/** Months to summarize for a user: from the month of their first pair to `lastMonth`. */
export function summaryMonthsForPairs(pairs: SummarySneaker[], lastMonth: string): string[] {
  const first = pairs.reduce<string | null>(
    (earliest, pair) => (!earliest || pair.addedOn < earliest ? pair.addedOn : earliest),
    null,
  );
  return first ? monthsBetween(toMonth(first), lastMonth) : [];
}

function toDateString(value: Date | null): string | null {
  return value ? value.toISOString().slice(0, 10) : null;
}

async function loadUserData(userId: string) {
  const rows = await db.select().from(sneakers).where(eq(sneakers.userId, userId));
  const pairs: SummarySneaker[] = rows.map((row) => ({
    id: row.id,
    brand: row.brand,
    model: row.model,
    nickname: row.nickname,
    condition: row.condition,
    size: row.size,
    sku: row.sku,
    catalogSource: row.catalogSource,
    purchaseDate: toDateString(row.purchaseDate),
    departureType: row.departureType,
    departedOn: toDateString(row.departedOn),
    addedOn: row.createdAt.toISOString().slice(0, 10),
  }));

  const skus = [...new Set(rows.flatMap((row) => (row.catalogSource && row.sku ? [row.sku] : [])))];
  const snapshotRows =
    skus.length > 0
      ? await db.select().from(priceSnapshots).where(inArray(priceSnapshots.sku, skus))
      : [];
  const snapshots: AnalyticsSnapshot[] = snapshotRows.map((row) => ({
    catalogSource: row.catalogSource,
    sku: row.sku,
    size: row.size,
    snapshotDate: row.snapshotDate.toISOString().slice(0, 10),
    price: row.price,
  }));

  const wears = await db
    .select({ sneakerId: sneakerWears.sneakerId, wornOn: sneakerWears.wornOn })
    .from(sneakerWears)
    .where(eq(sneakerWears.userId, userId));

  return { pairs, snapshots, wears };
}

export type MonthlySummaryRunResult = {
  users: number;
  summaries: number;
  notifications: number;
};

/**
 * Saves every missing monthly summary up to last month, for every user with pairs.
 * Only a new summary for last month gets a notification, so filling past months stays quiet.
 * Safe to run more than once: existing months are skipped.
 */
export async function runMonthlySummaries(now = new Date()): Promise<MonthlySummaryRunResult> {
  const lastMonth = previousMonth(now);
  const result: MonthlySummaryRunResult = { users: 0, summaries: 0, notifications: 0 };

  const candidates = await db
    .select({
      userId: users.id,
      notify: users.monthlySummaryEnabled,
      firstAddedAt: sql<Date>`min(${sneakers.createdAt})`.mapWith(
        (value: string | Date) => new Date(value),
      ),
      savedMonths: sql<number>`(
        select count(*) from ${monthlySummaries} where ${monthlySummaries.userId} = ${users.id}
      )`.mapWith(Number),
    })
    .from(users)
    .innerJoin(sneakers, eq(sneakers.userId, users.id))
    .groupBy(users.id);

  for (const candidate of candidates) {
    // Quick skip: a user who already has a row for every month since their first pair.
    const possibleMonths = monthsBetween(toMonth(candidate.firstAddedAt), lastMonth).length;
    if (candidate.savedMonths >= possibleMonths) continue;

    const saved = await db
      .select({ month: monthlySummaries.month })
      .from(monthlySummaries)
      .where(eq(monthlySummaries.userId, candidate.userId));
    const savedMonths = new Set(saved.map((row) => toMonth(row.month)));

    const { pairs, snapshots, wears } = await loadUserData(candidate.userId);
    const priceOn = createPriceLookup(snapshots);
    const values = summaryMonthsForPairs(pairs, lastMonth).flatMap((month) => {
      if (savedMonths.has(month)) return [];
      const data = buildMonthlySummary(month, pairs, wears, priceOn);
      return data
        ? [
            {
              userId: candidate.userId,
              month: monthStart(month),
              version: MONTHLY_SUMMARY_VERSION,
              data,
            },
          ]
        : [];
    });

    if (values.length === 0) continue;

    await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(monthlySummaries)
        .values(values)
        .onConflictDoNothing()
        .returning({ month: monthlySummaries.month });

      result.users += 1;
      result.summaries += inserted.length;

      if (candidate.notify && inserted.some((row) => toMonth(row.month) === lastMonth)) {
        await tx.insert(notifications).values({
          userId: candidate.userId,
          type: 'monthly_summary',
          data: { month: lastMonth },
        });
        result.notifications += 1;
      }
    });
  }

  return result;
}

/** A saved summary and the nearest saved months around it, or null when there is none. */
export async function getMonthlySummary(userId: string, month: string) {
  const start = monthStart(month);
  const [row] = await db
    .select()
    .from(monthlySummaries)
    .where(and(eq(monthlySummaries.userId, userId), eq(monthlySummaries.month, start)));

  if (!row) return null;

  const [[previous], [next]] = await Promise.all([
    db
      .select({ month: sql<string | null>`max(${monthlySummaries.month})::text` })
      .from(monthlySummaries)
      .where(and(eq(monthlySummaries.userId, userId), sql`${monthlySummaries.month} < ${start}`)),
    db
      .select({ month: sql<string | null>`min(${monthlySummaries.month})::text` })
      .from(monthlySummaries)
      .where(and(eq(monthlySummaries.userId, userId), sql`${monthlySummaries.month} > ${start}`)),
  ]);

  return {
    row,
    previousMonth: previous?.month ? toMonth(previous.month) : null,
    nextMonth: next?.month ? toMonth(next.month) : null,
  };
}
