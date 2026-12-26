import type {
  Analytics,
  AuthenticityBreakdown,
  BrandBreakdownEntry,
  ConditionBreakdownEntry,
  CostPerWearEntry,
  CostPerWearSummary,
  DepartureType,
  GrailListCostPoint,
  LocationBreakdownEntry,
  MostWornEntry,
  PortfolioEvent,
  PortfolioEventPair,
  PortfolioValuePoint,
  RealizedSale,
  RealizedSummary,
  SizeBreakdownEntry,
  SizeSystem,
  SneakerCondition,
  WearsByMonthPoint,
} from '@kixvault/shared';
import { inPrimarySizeSystem, sizeSystems, sneakerConditions } from '@kixvault/shared';
import { isCatalogPriced } from './catalog-priced';
import { computeCostPerWear } from './cost-per-wear';
import { summarizeRangeHistory } from './price-range-history';

export type AnalyticsSneaker = {
  id: string;
  brand: string;
  model: string;
  nickname: string | null;
  condition: SneakerCondition;
  size: string;
  sizeSystem: SizeSystem;
  sku: string | null;
  catalogSource: string | null;
  purchaseDate: string | null;
  purchasePrice?: string | null;
  /** Set when the pair left the vault. */
  departureType?: DepartureType | null;
  /** `YYYY-MM-DD` */
  departedOn?: string | null;
  salePrice?: string | null;
  isReplica?: boolean;
  /** Where the pair is stored. */
  location?: { id: string; name: string } | null;
};

export type AnalyticsSnapshot = {
  catalogSource: string;
  sku: string;
  size: string;
  sizeSystem: SizeSystem;
  /** `YYYY-MM-DD` */
  snapshotDate: string;
  price: string;
};

export type AnalyticsGrail = {
  sku: string | null;
  catalogSource: string | null;
  /** Null when the grail has no size; it then spans its cheapest to its priciest size. */
  targetSize: string | null;
  targetSizeSystem: SizeSystem;
};

export type AnalyticsWear = {
  sneakerId: string;
  /** `YYYY-MM-DD` */
  wornOn: string;
};

export const WEARS_MONTHS = 12;
export const MOST_WORN_LIMIT = 5;
export const BRAND_LIMIT = 6;
export const SIZE_LIMIT = 4;
export const LOCATION_LIMIT = 8;

function pairKey(source: string, sku: string, size: string, sizeSystem: SizeSystem): string {
  return `${source}:${sku}:${sizeSystem}:${Number(size).toFixed(1)}`;
}

function sneakerKey(sneaker: AnalyticsSneaker): string | null {
  if (!isCatalogPriced(sneaker)) {
    return null;
  }

  return pairKey(sneaker.catalogSource, sneaker.sku, sneaker.size, sneaker.sizeSystem);
}

type PriceHistory = { date: string; price: number }[];

/** Snapshots per pair (source, SKU, size and size system), oldest first. */
function groupSnapshotsByPair(snapshots: AnalyticsSnapshot[]): Map<string, PriceHistory> {
  const byPair = new Map<string, PriceHistory>();

  for (const snapshot of snapshots) {
    const key = pairKey(snapshot.catalogSource, snapshot.sku, snapshot.size, snapshot.sizeSystem);
    const list = byPair.get(key) ?? [];
    list.push({ date: snapshot.snapshotDate, price: Number(snapshot.price) });
    byPair.set(key, list);
  }

  for (const list of byPair.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date));
  }

  return byPair;
}

/** The most recent price on or before `date`, or null when there is none yet. */
function priceOn(history: PriceHistory, date: string): number | null {
  let latest: number | null = null;

  for (const entry of history) {
    if (entry.date > date) break;
    latest = entry.price;
  }

  return latest;
}

type TrackedHistory = {
  history: PriceHistory;
  /** `YYYY-MM-DD`; the item only counts from this date when set. */
  from?: string | null;
  /** `YYYY-MM-DD`; the item stops counting on this date when set. */
  until?: string | null;
};

/** Every date in the histories, oldest first. */
function historyDates(histories: PriceHistory[]): string[] {
  return [...new Set(histories.flatMap((history) => history.map((entry) => entry.date)))].sort();
}

/**
 * Sum of the tracked items' prices on each snapshot date, or on `dates` when given. Each item
 * uses its most recent snapshot on or before the date, so a missed snapshot does not drop it
 * out of the total. Dates where no item has a price are left out.
 */
function sumPricesByDate(
  tracked: TrackedHistory[],
  dates: string[] = historyDates(tracked.map((item) => item.history)),
): { date: string; value: number; count: number }[] {
  return dates.flatMap((date) => {
    let value = 0;
    let count = 0;

    for (const item of tracked) {
      if ((item.from && item.from > date) || (item.until && item.until <= date)) {
        continue;
      }

      const price = priceOn(item.history, date);

      if (price !== null) {
        value += price;
        count += 1;
      }
    }

    return count > 0 ? [{ date, value, count }] : [];
  });
}

/**
 * Returns a function that gives a pair's market price on a date: its most recent snapshot
 * on or before that date. Null for pairs without a catalog link or an earlier snapshot.
 */
export function createPriceLookup(
  snapshots: AnalyticsSnapshot[],
): (sneaker: AnalyticsSneaker, date: string) => number | null {
  const byPair = groupSnapshotsByPair(snapshots);

  return (sneaker, date) => {
    const key = sneakerKey(sneaker);
    const history = key ? byPair.get(key) : undefined;
    return history ? priceOn(history, date) : null;
  };
}

/**
 * Total market value of the collection on each snapshot date.
 *
 * Each pair uses its most recent snapshot on or before the date (so a missed snapshot does not
 * drop the pair out of the total), and only counts from its purchase date when one is set.
 * A retired pair stops counting on its departure date, so earlier points keep its value.
 * Pairs without a catalog link, or without any snapshot yet, are skipped.
 */
export function buildPortfolioValue(
  sneakers: AnalyticsSneaker[],
  snapshots: AnalyticsSnapshot[],
): PortfolioValuePoint[] {
  const byPair = groupSnapshotsByPair(snapshots);

  const tracked = sneakers.flatMap((sneaker) => {
    const key = sneakerKey(sneaker);
    const history = key ? byPair.get(key) : undefined;
    return history
      ? [{ history, from: sneaker.purchaseDate, until: sneaker.departedOn ?? null }]
      : [];
  });

  // Purchase and departure dates get their own points, so a step in value lands on the day it
  // happened and not on the next snapshot. Dates outside the price history are left out.
  const snapshotDates = historyDates(tracked.map((item) => item.history));
  const eventDates = tracked
    .flatMap((item) => [item.from, item.until])
    .filter((date): date is string => isWithin(date, snapshotDates));
  const dates = [...new Set([...snapshotDates, ...eventDates])].sort();

  return sumPricesByDate(tracked, dates).map(({ date, value, count }) => ({
    date,
    value,
    pairs: count,
  }));
}

/** Whether `date` falls between the first and last of the sorted `dates`. */
function isWithin(date: string | null | undefined, dates: string[]): date is string {
  const first = dates[0];
  const last = dates[dates.length - 1];
  return (
    typeof date === 'string' &&
    first !== undefined &&
    last !== undefined &&
    date >= first &&
    date <= last
  );
}

/**
 * When pairs joined or left the value line: a purchase date adds a pair and a departure date
 * removes it. Only pairs with price history are listed, as in `buildPortfolioValue`, and only
 * dates inside that history, so every event lines up with a point on the value line. Pairs
 * without those dates are skipped. Oldest first; added before removed on the same date.
 */
export function buildPortfolioEvents(
  sneakers: AnalyticsSneaker[],
  snapshots: AnalyticsSnapshot[],
): PortfolioEvent[] {
  const byPair = groupSnapshotsByPair(snapshots);
  const tracked = sneakers.filter((sneaker) => {
    const key = sneakerKey(sneaker);
    return key !== null && byPair.has(key);
  });
  const dates = historyDates(tracked.map((sneaker) => byPair.get(sneakerKey(sneaker) ?? '') ?? []));

  const events = new Map<string, PortfolioEvent>();

  const record = (
    date: string | null | undefined,
    type: PortfolioEvent['type'],
    pair: PortfolioEventPair,
  ) => {
    if (!isWithin(date, dates)) return;
    const key = `${date}:${type}`;
    const event = events.get(key) ?? { date, type, pairs: [] };
    event.pairs.push(pair);
    events.set(key, event);
  };

  for (const sneaker of tracked) {
    const pair = { model: sneaker.model, colorway: sneaker.nickname?.trim() || null };
    record(sneaker.purchaseDate, 'added', pair);
    record(sneaker.departedOn, 'removed', pair);
  }

  return [...events.values()]
    .map((event) => ({
      ...event,
      pairs: event.pairs.sort(
        (a, b) =>
          a.model.localeCompare(b.model) || (a.colorway ?? '').localeCompare(b.colorway ?? ''),
      ),
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.type.localeCompare(b.type));
}

function isTrackedGrail(grail: AnalyticsGrail): boolean {
  return Boolean(grail.catalogSource && grail.sku);
}

/** Daily lowest and highest price across a product's sizes, oldest first, by source and SKU. */
function groupRangeByProduct(
  snapshots: AnalyticsSnapshot[],
): Map<string, { low: PriceHistory; high: PriceHistory }> {
  const byProduct = new Map<string, AnalyticsSnapshot[]>();

  for (const snapshot of snapshots) {
    const key = `${snapshot.catalogSource}:${snapshot.sku}`;
    const list = byProduct.get(key) ?? [];
    list.push(snapshot);
    byProduct.set(key, list);
  }

  return new Map(
    [...byProduct].map(([key, productSnapshots]) => {
      // The range covers the product's main size system, as `getPriceRangeHistory` does.
      const range = summarizeRangeHistory(
        inPrimarySizeSystem(productSnapshots).map((snapshot) => ({
          snapshotDate: snapshot.snapshotDate,
          price: Number(snapshot.price),
        })),
      ).reverse();

      return [
        key,
        {
          low: range.map((entry) => ({ date: entry.snapshotDate, price: entry.low })),
          high: range.map((entry) => ({ date: entry.snapshotDate, price: entry.high })),
        },
      ];
    }),
  );
}

/**
 * What buying every grail on the current list would have cost on each snapshot date.
 * `confirmed` is the total for grails with a size, whose price is known. `low` and `high` add
 * every grail without a size in its cheapest or priciest size. Grails count across their whole
 * price history, not just since they were added, so the lines show how the list's price moved.
 * Grails without a catalog link have no history and are left out.
 */
export function buildGrailListCost(
  grails: AnalyticsGrail[],
  snapshots: AnalyticsSnapshot[],
): GrailListCostPoint[] {
  const byPair = groupSnapshotsByPair(snapshots);
  const rangeByProduct = groupRangeByProduct(snapshots);
  const sized: PriceHistory[] = [];
  const unsized: { low: PriceHistory; high: PriceHistory }[] = [];

  for (const grail of grails) {
    if (!grail.catalogSource || !grail.sku) {
      continue;
    }

    if (grail.targetSize === null) {
      const range = rangeByProduct.get(`${grail.catalogSource}:${grail.sku}`);
      if (range?.low.length) unsized.push(range);
    } else {
      const history = byPair.get(
        pairKey(grail.catalogSource, grail.sku, grail.targetSize, grail.targetSizeSystem),
      );
      if (history) sized.push(history);
    }
  }

  // All three totals use the same dates; a missing date in one carries its last price forward.
  const dates = historyDates([...sized, ...unsized.map((range) => range.low)]);
  const sum = (histories: PriceHistory[]) =>
    new Map(
      sumPricesByDate(
        histories.map((history) => ({ history })),
        dates,
      ).map((point) => [point.date, point.value]),
    );
  const confirmed = sum(sized);
  const lows = sum([...sized, ...unsized.map((range) => range.low)]);
  const highs = sum([...sized, ...unsized.map((range) => range.high)]);

  return dates.flatMap((date) => {
    const low = lows.get(date);
    return low === undefined
      ? []
      : [{ date, confirmed: confirmed.get(date) ?? null, low, high: highs.get(date) ?? low }];
  });
}

/** Wear counts for the `months` calendar months ending at `now`'s month, oldest first. */
export function buildWearsByMonth(
  wears: AnalyticsWear[],
  now: Date,
  months = WEARS_MONTHS,
): WearsByMonthPoint[] {
  const counts = new Map<string, number>();

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    counts.set(date.toISOString().slice(0, 7), 0);
  }

  for (const wear of wears) {
    const month = wear.wornOn.slice(0, 7);
    const current = counts.get(month);
    if (current !== undefined) {
      counts.set(month, current + 1);
    }
  }

  return [...counts.entries()].map(([month, count]) => ({ month, count }));
}

export function sneakerDisplayName(sneaker: Pick<AnalyticsSneaker, 'model' | 'nickname'>): string {
  return sneaker.nickname?.trim() || sneaker.model;
}

/** Most-worn pairs of all time, most worn first. Ties break alphabetically by name. */
export function buildMostWorn(
  wears: AnalyticsWear[],
  sneakers: AnalyticsSneaker[],
  limit = MOST_WORN_LIMIT,
): MostWornEntry[] {
  const counts = new Map<string, number>();
  for (const wear of wears) {
    counts.set(wear.sneakerId, (counts.get(wear.sneakerId) ?? 0) + 1);
  }

  const entries: MostWornEntry[] = [];
  for (const sneaker of sneakers) {
    const count = counts.get(sneaker.id);
    if (count) {
      entries.push({ sneakerId: sneaker.id, name: sneakerDisplayName(sneaker), count });
    }
  }

  entries.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return entries.slice(0, limit);
}

const COST_PER_WEAR_LIMIT = 5;

/**
 * Best and worst cost per wear among pairs with a known price and at least one wear.
 * Pass active pairs only.
 */
export function buildCostPerWear(
  wears: AnalyticsWear[],
  sneakers: AnalyticsSneaker[],
  limit = COST_PER_WEAR_LIMIT,
): CostPerWearSummary {
  const counts = new Map<string, number>();
  for (const wear of wears) {
    counts.set(wear.sneakerId, (counts.get(wear.sneakerId) ?? 0) + 1);
  }

  const entries: CostPerWearEntry[] = [];
  let totalPaid = 0;
  let totalWears = 0;
  for (const sneaker of sneakers) {
    const wearCount = counts.get(sneaker.id) ?? 0;
    const price = computeCostPerWear(sneaker.purchasePrice, wearCount);
    if (price == null) {
      continue;
    }
    const purchasePrice = Number(sneaker.purchasePrice);
    totalPaid += purchasePrice;
    totalWears += wearCount;
    entries.push({
      sneakerId: sneaker.id,
      name: sneakerDisplayName(sneaker),
      wearCount,
      purchasePrice,
      costPerWear: price,
    });
  }

  const byName = (a: CostPerWearEntry, b: CostPerWearEntry) => a.name.localeCompare(b.name);
  return {
    average: totalWears > 0 ? Math.round((totalPaid / totalWears) * 100) / 100 : null,
    best: [...entries]
      .sort((a, b) => a.costPerWear - b.costPerWear || byName(a, b))
      .slice(0, limit),
    worst: [...entries]
      .sort((a, b) => b.costPerWear - a.costPerWear || byName(a, b))
      .slice(0, limit),
  };
}

/** Pairs per brand, largest first. Brands past `limit` are grouped into "Other". */
export function buildBrandBreakdown(
  sneakers: AnalyticsSneaker[],
  limit = BRAND_LIMIT,
): BrandBreakdownEntry[] {
  const counts = new Map<string, number>();
  for (const sneaker of sneakers) {
    const brand = sneaker.brand.trim() || 'Unknown';
    counts.set(brand, (counts.get(brand) ?? 0) + 1);
  }

  const sorted = [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  if (sorted.length <= limit) {
    return sorted;
  }

  const top = sorted.slice(0, limit);
  const other = sorted.slice(limit).reduce((sum, entry) => sum + entry.count, 0);
  return [...top, { label: 'Other', count: other }];
}

/** Pairs per condition in condition order (deadstock to beat), omitting empty conditions. */
export function buildConditionBreakdown(sneakers: AnalyticsSneaker[]): ConditionBreakdownEntry[] {
  return sneakerConditions
    .map((condition) => ({
      condition,
      count: sneakers.filter((sneaker) => sneaker.condition === condition).length,
    }))
    .filter((entry) => entry.count > 0);
}

/**
 * Pairs per size, most common first. A men's 10 and a women's 10 are different sizes, so they
 * count apart. Ties go to the men's, women's, youth order and then the smaller size. Sizes past
 * `limit` are grouped into one entry with no size.
 */
export function buildSizeBreakdown(
  sneakers: AnalyticsSneaker[],
  limit = SIZE_LIMIT,
): SizeBreakdownEntry[] {
  const counts = new Map<string, { size: number; sizeSystem: SizeSystem; count: number }>();
  for (const sneaker of sneakers) {
    const size = Number(sneaker.size);
    const key = `${sneaker.sizeSystem}:${size}`;
    const entry = counts.get(key) ?? { size, sizeSystem: sneaker.sizeSystem, count: 0 };
    entry.count += 1;
    counts.set(key, entry);
  }

  const order = (system: SizeSystem) => sizeSystems.indexOf(system);
  const sorted = [...counts.values()]
    .sort(
      (a, b) => b.count - a.count || order(a.sizeSystem) - order(b.sizeSystem) || a.size - b.size,
    )
    .map(({ size, sizeSystem, count }) => ({ size: String(size), sizeSystem, count }));

  if (sorted.length <= limit) {
    return sorted;
  }

  const other = sorted.slice(limit).reduce((sum, entry) => sum + entry.count, 0);
  return [...sorted.slice(0, limit), { size: null, sizeSystem: null, count: other }];
}

/**
 * Realized gain or loss on sold pairs, kept apart from the unrealized gain on pairs still owned.
 * A sold pair without a purchase price is listed but left out of the total.
 */
export function buildRealized(sneakers: AnalyticsSneaker[]): RealizedSummary {
  const sales: RealizedSale[] = [];

  for (const sneaker of sneakers) {
    if (sneaker.departureType !== 'sold' || sneaker.salePrice == null || !sneaker.departedOn) {
      continue;
    }

    const salePrice = Number(sneaker.salePrice);
    const purchasePrice = sneaker.purchasePrice != null ? Number(sneaker.purchasePrice) : null;

    sales.push({
      sneakerId: sneaker.id,
      name: sneakerDisplayName(sneaker),
      departedOn: sneaker.departedOn,
      salePrice,
      purchasePrice,
      gainLoss: purchasePrice !== null ? Math.round((salePrice - purchasePrice) * 100) / 100 : null,
    });
  }

  sales.sort((a, b) => b.departedOn.localeCompare(a.departedOn) || a.name.localeCompare(b.name));

  const withGain = sales.filter((sale) => sale.gainLoss !== null);
  const totalGainLoss =
    withGain.length > 0
      ? Math.round(withGain.reduce((sum, sale) => sum + (sale.gainLoss ?? 0), 0) * 100) / 100
      : null;

  return { totalGainLoss, soldCount: sales.length, sales };
}

/**
 * Pairs per location, largest first. Locations past `limit` are grouped into one entry, and
 * pairs without a location come last. Empty when no pair has a location, so owners who don't
 * use locations never see the chart.
 */
export function buildLocationBreakdown(
  sneakers: AnalyticsSneaker[],
  limit = LOCATION_LIMIT,
): LocationBreakdownEntry[] {
  const counts = new Map<string, { name: string; count: number }>();
  let withoutLocation = 0;

  for (const { location } of sneakers) {
    if (!location) {
      withoutLocation += 1;
      continue;
    }

    const entry = counts.get(location.id) ?? { name: location.name, count: 0 };
    entry.count += 1;
    counts.set(location.id, entry);
  }

  if (counts.size === 0) {
    return [];
  }

  const sorted = [...counts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );
  const other = sorted.slice(limit).reduce((sum, entry) => sum + entry.count, 0);

  return [
    ...sorted.slice(0, limit).map((entry) => ({ type: 'location' as const, ...entry })),
    ...(other > 0 ? [{ type: 'other' as const, name: null, count: other }] : []),
    ...(withoutLocation > 0 ? [{ type: 'none' as const, name: null, count: withoutLocation }] : []),
  ];
}

export function buildAuthenticityBreakdown(sneakers: AnalyticsSneaker[]): AuthenticityBreakdown {
  const replica = sneakers.filter((sneaker) => sneaker.isReplica).length;
  return { authentic: sneakers.length - replica, replica };
}

export function buildAnalytics(input: {
  sneakers: AnalyticsSneaker[];
  grails: AnalyticsGrail[];
  snapshots: AnalyticsSnapshot[];
  wears: AnalyticsWear[];
  now: Date;
  /** With rep tracking off the breakdown is null, so owners without reps never see the chart. */
  replicasEnabled?: boolean;
}): Analytics {
  const { sneakers: allSneakers, grails, snapshots, wears, now, replicasEnabled = false } = input;
  // Retired pairs only shape the value history and the realized figures. Everything else
  // describes the collection as it is today.
  const sneakers = allSneakers.filter((sneaker) => !sneaker.departureType);

  return {
    portfolioValue: buildPortfolioValue(allSneakers, snapshots),
    portfolioEvents: buildPortfolioEvents(allSneakers, snapshots),
    trackedPairs: sneakers.filter((sneaker) => sneakerKey(sneaker) !== null).length,
    totalPairs: sneakers.length,
    grailListCost: buildGrailListCost(grails, snapshots),
    trackedGrails: grails.filter(isTrackedGrail).length,
    totalGrails: grails.length,
    wearsByMonth: buildWearsByMonth(wears, now),
    mostWorn: buildMostWorn(wears, sneakers),
    brands: buildBrandBreakdown(sneakers),
    conditions: buildConditionBreakdown(sneakers),
    sizes: buildSizeBreakdown(sneakers),
    locations: buildLocationBreakdown(sneakers),
    realized: buildRealized(allSneakers),
    costPerWear: buildCostPerWear(wears, sneakers),
    authenticity: replicasEnabled ? buildAuthenticityBreakdown(sneakers) : null,
  };
}
