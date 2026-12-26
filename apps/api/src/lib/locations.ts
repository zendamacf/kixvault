import { locations, sneakers } from '@kixvault/db';
import type { LocationFilter } from '@kixvault/shared';
import { NO_LOCATION_FILTER } from '@kixvault/shared';
import { and, eq, inArray, isNull, type SQL, sql } from 'drizzle-orm';
import { db } from './db';

const PG_UNIQUE_VIOLATION = '23505';

const locationColumns = { id: locations.id, name: locations.name };

export type Location = { id: string; name: string };

export function listLocationsForUser(userId: string): Promise<Location[]> {
  return db
    .select(locationColumns)
    .from(locations)
    .where(eq(locations.userId, userId))
    .orderBy(sql`lower(${locations.name})`);
}

/** Returns null when the user already has a location with this name, ignoring case. */
export async function createLocation(userId: string, name: string): Promise<Location | null> {
  const [row] = await db
    .insert(locations)
    .values({ userId, name })
    .onConflictDoNothing()
    .returning(locationColumns);

  return row ?? null;
}

/** Drizzle wraps the driver error, so the Postgres code can be on the error or on its cause. */
export function isUniqueViolation(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  return (
    ('code' in error && error.code === PG_UNIQUE_VIOLATION) ||
    (error.cause !== undefined && isUniqueViolation(error.cause))
  );
}

export type RenameLocationResult =
  | { ok: true; location: Location }
  | { ok: false; reason: 'not_found' | 'duplicate' };

export async function renameLocation(
  userId: string,
  id: string,
  name: string,
): Promise<RenameLocationResult> {
  try {
    const [row] = await db
      .update(locations)
      .set({ name })
      .where(and(eq(locations.id, id), eq(locations.userId, userId)))
      .returning(locationColumns);

    return row ? { ok: true, location: row } : { ok: false, reason: 'not_found' };
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, reason: 'duplicate' };
    }

    throw error;
  }
}

/** Pairs in the location stay in the vault. The database sets their location to null. */
export async function deleteLocation(userId: string, id: string): Promise<boolean> {
  const rows = await db
    .delete(locations)
    .where(and(eq(locations.id, id), eq(locations.userId, userId)))
    .returning({ id: locations.id });

  return rows.length > 0;
}

/**
 * The foreign key accepts any location, so this check stops a user from storing a pair in the
 * location of another user. Returns an error message, or null when the location can be used.
 */
export async function getLocationError(
  userId: string,
  locationId: string | null | undefined,
): Promise<string | null> {
  if (!locationId) {
    return null;
  }

  const [row] = await db
    .select({ id: locations.id })
    .from(locations)
    .where(and(eq(locations.id, locationId), eq(locations.userId, userId)));

  return row ? null : 'Location not found';
}

export async function getLocationsForSneakers(
  rows: { locationId: string | null }[],
): Promise<Map<string, Location>> {
  const ids = [...new Set(rows.flatMap((row) => row.locationId ?? []))];

  if (ids.length === 0) {
    return new Map();
  }

  const found = await db.select(locationColumns).from(locations).where(inArray(locations.id, ids));

  return new Map(found.map((location) => [location.id, location]));
}

export function buildLocationCondition(filter: LocationFilter): SQL {
  return filter === NO_LOCATION_FILTER
    ? isNull(sneakers.locationId)
    : eq(sneakers.locationId, filter);
}
