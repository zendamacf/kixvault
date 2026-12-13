import type { sneakers as sneakersTable } from '@kixvault/db';
import type { DepartureType } from '@kixvault/shared';
import { departureAllowedForReplica } from '@kixvault/shared';

type SneakerRow = typeof sneakersTable.$inferSelect;
type SneakerInsert = typeof sneakersTable.$inferInsert;

type ReplicaInput = {
  isReplica?: boolean;
  replicaBatch?: string | null;
};

type ReplicaResult<T> = { ok: true; value: T } | { ok: false; error: string };

export const REPLICAS_DISABLED_ERROR = 'Turn on rep tracking in settings to mark a pair as a rep';
export const REPLICA_MARKET_VALUE_ERROR = 'Reps have no market value';
export const REPLICA_DEPARTURE_ERROR = 'Reps cannot be sold or traded';

/** A batch only means something for a rep, so it is dropped for any other pair. */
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
    // The schema trims the batch, so an empty one is the only blank left to clear.
    value: { isReplica, replicaBatch: isReplica ? input.replicaBatch || null : null },
  };
}

function nextReplicaBatch(
  isReplica: boolean,
  existing: string | null,
  input: string | null | undefined,
): string | null {
  if (!isReplica) {
    return null;
  }

  return input === undefined ? existing : input || null;
}

/**
 * Making a pair authentic again is allowed with rep tracking off, so an owner who turned the
 * setting off can still correct a pair marked by mistake.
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

  // A leftover manual value would come back if the pair became authentic again later.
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

export function getReplicaDepartureError(
  row: Pick<SneakerRow, 'isReplica'>,
  departureType: DepartureType,
): string | null {
  return row.isReplica && !departureAllowedForReplica(departureType)
    ? REPLICA_DEPARTURE_ERROR
    : null;
}
