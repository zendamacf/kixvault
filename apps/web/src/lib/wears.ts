export type CalendarWear = {
  id: string;
  sneakerId: string;
  wornOn: string;
  brand: string;
  model: string;
  nickname: string | null;
  colorway: string | null;
  primaryImage: { id: string; url: string } | null;
};

/** Brand and model, as shown for a worn pair. */
export function wearLabel(wear: Pick<CalendarWear, 'brand' | 'model'>): string {
  return `${wear.brand} ${wear.model}`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local calendar day as YYYY-MM-DD. */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Weekday, month and day in the active locale, for example "Wednesday, December 2". */
export function formatWearDay(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

/** Parses YYYY-MM-DD as a local date at midnight. */
export function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

/**
 * Weeks (Monday first) covering the given month, padded with days from the
 * neighbouring months so every row has seven days.
 */
export function buildMonthGrid(year: number, month: number): Date[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekCount = Math.ceil((offset + daysInMonth) / 7);
  const weeks: Date[][] = [];

  for (let week = 0; week < weekCount; week++) {
    const days: Date[] = [];

    for (let day = 0; day < 7; day++) {
      days.push(new Date(year, month, 1 - offset + week * 7 + day));
    }

    weeks.push(days);
  }

  return weeks;
}

/** First and last visible day of the month grid, as YYYY-MM-DD. */
export function getMonthRange(year: number, month: number): { from: string; to: string } {
  const weeks = buildMonthGrid(year, month);
  const lastWeek = weeks[weeks.length - 1];

  return { from: toIsoDate(weeks[0][0]), to: toIsoDate(lastWeek[6]) };
}

const RECENT_WEAR_MS = 5000;
const recentlyLogged = new Set<string>();

function recentKey(sneakerId: string, wornOn: string): string {
  return `${sneakerId}:${wornOn}`;
}

/** Remembers a wear logged just now so the calendar can animate it in once it loads. */
export function markWearLogged(sneakerId: string, wornOn: string) {
  const key = recentKey(sneakerId, wornOn);

  recentlyLogged.add(key);
  setTimeout(() => recentlyLogged.delete(key), RECENT_WEAR_MS);
}

export function wasWearJustLogged(wear: Pick<CalendarWear, 'sneakerId' | 'wornOn'>): boolean {
  return recentlyLogged.has(recentKey(wear.sneakerId, wear.wornOn));
}

export function groupWearsByDay(wears: CalendarWear[]): Map<string, CalendarWear[]> {
  const groups = new Map<string, CalendarWear[]>();

  for (const wear of wears) {
    const group = groups.get(wear.wornOn);

    if (group) {
      group.push(wear);
    } else {
      groups.set(wear.wornOn, [wear]);
    }
  }

  return groups;
}

type PairTally = { name: string; count: number; last: string };

export type MonthSummary = {
  wearCount: number;
  pairCount: number;
  /** Most worn pair in the month. Ties go to the pair worn most recently. */
  top: { name: string; count: number } | null;
};

/** Totals for the wears that fall inside the given month (the grid also shows neighbouring days). */
export function summarizeMonth(wears: CalendarWear[], year: number, month: number): MonthSummary {
  const prefix = `${year}-${pad(month + 1)}-`;
  const counts = new Map<string, PairTally>();
  let wearCount = 0;

  for (const wear of wears) {
    if (!wear.wornOn.startsWith(prefix)) {
      continue;
    }

    wearCount++;
    const entry = counts.get(wear.sneakerId);

    if (entry) {
      entry.count++;
      if (wear.wornOn > entry.last) {
        entry.last = wear.wornOn;
      }
    } else {
      counts.set(wear.sneakerId, { name: wearLabel(wear), count: 1, last: wear.wornOn });
    }
  }

  let top: PairTally | null = null;

  for (const entry of counts.values()) {
    if (!top || entry.count > top.count || (entry.count === top.count && entry.last > top.last)) {
      top = entry;
    }
  }

  return {
    wearCount,
    pairCount: counts.size,
    top: top ? { name: top.name, count: top.count } : null,
  };
}

/** Case-insensitive match on brand, model, nickname, and colorway. */
export function matchesSneakerSearch(
  sneaker: { brand: string; model: string; nickname: string | null; colorway: string | null },
  search: string,
): boolean {
  const terms = search.toLowerCase().split(/\s+/).filter(Boolean);

  if (terms.length === 0) {
    return true;
  }

  const haystack = [sneaker.brand, sneaker.model, sneaker.nickname, sneaker.colorway]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return terms.every((term) => haystack.includes(term));
}

/** Most recently worn first, then never-worn pairs by brand and model. */
export function sortSneakersForQuickLog<
  T extends { brand: string; model: string; lastWornOn: string | null },
>(sneakers: T[]): T[] {
  return [...sneakers].sort((a, b) => {
    if (a.lastWornOn && b.lastWornOn && a.lastWornOn !== b.lastWornOn) {
      return a.lastWornOn < b.lastWornOn ? 1 : -1;
    }

    if (a.lastWornOn && !b.lastWornOn) {
      return -1;
    }

    if (!a.lastWornOn && b.lastWornOn) {
      return 1;
    }

    return `${a.brand} ${a.model}`.localeCompare(`${b.brand} ${b.model}`);
  });
}
