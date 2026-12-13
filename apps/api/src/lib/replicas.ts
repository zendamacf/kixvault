import type { sneakers as sneakersTable } from '@kixvault/db';
import type { DepartureType } from '@kixvault/shared';
import { departureAllowedForReplica } from '@kixvault/shared';

type SneakerRow = typeof sneakersTable.$inferSelect;
type SneakerInsert = typeof sneakersTable.$inferInsert;

type ReplicaInput = {
  isReplica?: boolean;
  replicaBatch?: string | null;
};

export type ReplicaResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const REPLICAS_DISABLED_ERROR = 'Turn on rep tracking in settings to mark a pair as a rep';
export const REPLICA_MARKET_VALUE_ERROR = 'Reps have no market value';
export const REPLICA_DEPARTURE_ERROR = 'Reps cannot be sold or traded';

/** An empty or blank batch counts as no batch. */
function normalizeBatch(batch: string | null | undefined): string | null {
  return batch?.trim() || null;
}

/**
 * The rep columns for a new pair. Only an owner with rep tracking on can add a rep. A batch
 * without the rep flag is dropped, because only reps have a batch.
 */
export function resolveNewSneakerReplica(
  input: ReplicaInput,
  replicasEnabled: boolean,
): ReplicaResult<{ isReplica: boolean; replicaBatch: string | null }> {
  const isReplica = input.isReplica ?? false;

  if (isReplica && !replicasEnabled) {
    return { ok: false, error: REPLICAS_DISABLED_ERROR };
  }

  return {
    ok: true,
    value: { isReplica, replicaBatch: isReplica ? normalizeBatch(input.replicaBatch) : null },
  };
}

/** Only reps have a batch. An omitted batch keeps the stored one. */
function nextReplicaBatch(
  isReplica: boolean,
  existing: string | null,
  input: string | null | undefined,
): string | null {
  if (!isReplica) {
    return null;
  }

  return input === undefined ? existing : normalizeBatch(input);
}

/**
 * The rep columns to change on an update.
 *
 * Rep tracking must be on to make a pair a rep. Making a pair authentic again is always
 * allowed, so an owner who turned the setting off can still correct a pair. A pair that becomes
 * a rep loses its manual market value, and a rep cannot get a new one.
 */
export function resolveReplicaUpdate(
  existing: Pick<SneakerRow, 'isReplica' | 'replicaBatch'>,
  input: ReplicaInput & { manualMarketValue?: number | null },
  replicasEnabled: boolean,
): ReplicaResult<Partial<SneakerInsert>> {
  const isReplica = input.isReplica ?? existing.isReplica;

  if (isReplica && !existing.isReplica && !replicasEnabled) {
    return { ok: false, error: REPLICAS_DISABLED_ERROR };
  }

  if (isReplica && input.manualMarketValue != null) {
    return { ok: false, error: REPLICA_MARKET_VALUE_ERROR };
  }

  const updates: Partial<SneakerInsert> = {};

  if (isReplica !== existing.isReplica) {
    updates.isReplica = isReplica;
  }

  if (isReplica && !existing.isReplica) {
    updates.manualMarketValue = null;
    updates.manualMarketValueSetAt = null;
  }

  const replicaBatch = nextReplicaBatch(isReplica, existing.replicaBatch, input.replicaBatch);

  if (replicaBatch !== existing.replicaBatch) {
    updates.replicaBatch = replicaBatch;
  }

  return { ok: true, value: updates };
}

/** Selling or trading a rep is not supported. Other departures are fine. */
export function checkReplicaDeparture(
  row: Pick<SneakerRow, 'isReplica'>,
  departureType: DepartureType,
): ReplicaResult<null> {
  if (row.isReplica && !departureAllowedForReplica(departureType)) {
    return { ok: false, error: REPLICA_DEPARTURE_ERROR };
  }

  return { ok: true, value: null };
}
