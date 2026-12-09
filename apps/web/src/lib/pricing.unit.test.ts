import { describe, expect, test } from 'bun:test';
import { sortSnapshotsAscending } from './pricing';

describe('pricing helpers', () => {
  test('sorts snapshots oldest-first without mutating the input', () => {
    const input = [
      { snapshotDate: '2026-07-20', price: 250 },
      { snapshotDate: '2026-07-06', price: 230 },
      { snapshotDate: '2026-07-13', price: 240 },
    ];

    expect(sortSnapshotsAscending(input).map((entry) => entry.snapshotDate)).toEqual([
      '2026-07-06',
      '2026-07-13',
      '2026-07-20',
    ]);
    expect(input[0]?.snapshotDate).toBe('2026-07-20');
  });
});
