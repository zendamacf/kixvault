import { describe, expect, test } from 'bun:test';
import { departureTypes } from '@kixvault/shared';
import {
  checkReplicaDeparture,
  REPLICA_DEPARTURE_ERROR,
  REPLICA_MARKET_VALUE_ERROR,
  REPLICAS_DISABLED_ERROR,
  resolveNewSneakerReplica,
  resolveReplicaUpdate,
} from './replicas';

const authentic = { isReplica: false, replicaBatch: null };
const rep = { isReplica: true, replicaBatch: 'LJR' };

describe('resolveNewSneakerReplica', () => {
  test('adds a pair that is not a rep when the flag is omitted or false', () => {
    expect(resolveNewSneakerReplica({}, false)).toEqual({
      ok: true,
      value: { isReplica: false, replicaBatch: null },
    });
    expect(resolveNewSneakerReplica({ isReplica: false }, true)).toEqual({
      ok: true,
      value: { isReplica: false, replicaBatch: null },
    });
  });

  test('drops a batch sent for a pair that is not a rep', () => {
    expect(resolveNewSneakerReplica({ replicaBatch: 'LJR' }, true)).toEqual({
      ok: true,
      value: { isReplica: false, replicaBatch: null },
    });
  });

  test('adds a rep with a trimmed batch when rep tracking is on', () => {
    expect(resolveNewSneakerReplica({ isReplica: true, replicaBatch: ' PK ' }, true)).toEqual({
      ok: true,
      value: { isReplica: true, replicaBatch: 'PK' },
    });
  });

  test('stores no batch for a rep with an empty or missing batch', () => {
    expect(resolveNewSneakerReplica({ isReplica: true, replicaBatch: '  ' }, true)).toEqual({
      ok: true,
      value: { isReplica: true, replicaBatch: null },
    });
    expect(resolveNewSneakerReplica({ isReplica: true }, true)).toEqual({
      ok: true,
      value: { isReplica: true, replicaBatch: null },
    });
  });

  test('refuses a rep when rep tracking is off', () => {
    expect(resolveNewSneakerReplica({ isReplica: true }, false)).toEqual({
      ok: false,
      error: REPLICAS_DISABLED_ERROR,
    });
  });
});

describe('resolveReplicaUpdate', () => {
  test('changes nothing when the input has no rep fields', () => {
    expect(resolveReplicaUpdate(authentic, {}, false)).toEqual({ ok: true, value: {} });
    expect(resolveReplicaUpdate(rep, {}, false)).toEqual({ ok: true, value: {} });
  });

  test('makes a pair a rep and clears its manual market value', () => {
    expect(resolveReplicaUpdate(authentic, { isReplica: true, replicaBatch: 'LJR' }, true)).toEqual(
      {
        ok: true,
        value: {
          isReplica: true,
          manualMarketValue: null,
          manualMarketValueSetAt: null,
          replicaBatch: 'LJR',
        },
      },
    );
  });

  test('refuses to make a pair a rep when rep tracking is off', () => {
    expect(resolveReplicaUpdate(authentic, { isReplica: true }, false)).toEqual({
      ok: false,
      error: REPLICAS_DISABLED_ERROR,
    });
  });

  test('lets an owner with rep tracking off keep editing an existing rep', () => {
    expect(resolveReplicaUpdate(rep, { isReplica: true, replicaBatch: 'PK' }, false)).toEqual({
      ok: true,
      value: { replicaBatch: 'PK' },
    });
  });

  test('makes a rep authentic again and clears its batch, even with rep tracking off', () => {
    expect(resolveReplicaUpdate(rep, { isReplica: false }, false)).toEqual({
      ok: true,
      value: { isReplica: false, replicaBatch: null },
    });
  });

  test('ignores a batch for a pair that stays authentic', () => {
    expect(resolveReplicaUpdate(authentic, { replicaBatch: 'LJR' }, true)).toEqual({
      ok: true,
      value: {},
    });
  });

  test('clears the batch of a rep when it is sent empty', () => {
    expect(resolveReplicaUpdate(rep, { replicaBatch: '' }, true)).toEqual({
      ok: true,
      value: { replicaBatch: null },
    });
  });

  test('refuses a manual market value for a rep or a pair becoming one', () => {
    expect(resolveReplicaUpdate(rep, { manualMarketValue: 120 }, true)).toEqual({
      ok: false,
      error: REPLICA_MARKET_VALUE_ERROR,
    });
    expect(
      resolveReplicaUpdate(authentic, { isReplica: true, manualMarketValue: 120 }, true),
    ).toEqual({ ok: false, error: REPLICA_MARKET_VALUE_ERROR });
  });

  test('accepts clearing the manual market value of a rep', () => {
    expect(resolveReplicaUpdate(rep, { manualMarketValue: null }, true)).toEqual({
      ok: true,
      value: {},
    });
  });

  test('accepts a manual market value for a rep that becomes authentic', () => {
    expect(resolveReplicaUpdate(rep, { isReplica: false, manualMarketValue: 120 }, true)).toEqual({
      ok: true,
      value: { isReplica: false, replicaBatch: null },
    });
  });
});

describe('checkReplicaDeparture', () => {
  test('refuses sold and traded for a rep', () => {
    for (const departureType of ['sold', 'traded'] as const) {
      expect(checkReplicaDeparture(rep, departureType)).toEqual({
        ok: false,
        error: REPLICA_DEPARTURE_ERROR,
      });
    }
  });

  test('accepts other departures for a rep', () => {
    for (const departureType of ['donated', 'gifted', 'lost', 'other'] as const) {
      expect(checkReplicaDeparture(rep, departureType)).toEqual({ ok: true, value: null });
    }
  });

  test('accepts every departure for a pair that is not a rep', () => {
    for (const departureType of departureTypes) {
      expect(checkReplicaDeparture(authentic, departureType).ok).toBe(true);
    }
  });
});
