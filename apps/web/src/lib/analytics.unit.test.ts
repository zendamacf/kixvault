import { describe, expect, test } from 'bun:test';
import { formatMonth, inRange, monthsInRange, rangeStart, valueChange } from './analytics';

describe('formatMonth', () => {
  test('formats short and long labels', () => {
    expect(formatMonth('2026-11', 'short')).toContain('Nov');
    expect(formatMonth('2026-11', 'long')).toContain('2026');
  });

  test('adds the year to January short labels', () => {
    expect(formatMonth('2026-01', 'short')).toContain('2026');
  });

  test('handles missing or malformed values', () => {
    expect(formatMonth(undefined, 'short')).toBe('—');
    expect(formatMonth('nonsense', 'short')).toBe('nonsense');
  });
});

describe('range helpers', () => {
  const now = new Date('2026-12-15T10:00:00Z');

  test('starts each range that many days back and leaves all time open', () => {
    expect(rangeStart('30d', now)).toBe('2026-11-15');
    expect(rangeStart('90d', now)).toBe('2026-09-16');
    expect(rangeStart('1y', now)).toBe('2025-12-15');
    expect(rangeStart('all', now)).toBeNull();
  });

  test('keeps items on or after the start', () => {
    const items = [{ date: '2026-11-14' }, { date: '2026-11-15' }, { date: '2026-12-01' }];
    expect(inRange(items, '2026-11-15')).toEqual(items.slice(1));
    expect(inRange(items, null)).toEqual(items);
  });

  test('keeps the month the range starts in', () => {
    const months = [{ month: '2026-10' }, { month: '2026-11' }, { month: '2026-12' }];
    expect(monthsInRange(months, '2026-11-15')).toEqual(months.slice(1));
    expect(monthsInRange(months, null)).toEqual(months);
  });
});

describe('valueChange', () => {
  const points = [
    { date: '2026-10-01', value: 1000 },
    { date: '2026-11-10', value: 1500 },
    { date: '2026-12-10', value: 1800 },
  ];
  const events = [
    { date: '2026-10-01', type: 'added' as const, pairs: [{}] },
    { date: '2026-11-20', type: 'added' as const, pairs: [{}, {}] },
    { date: '2026-12-01', type: 'removed' as const, pairs: [{}] },
  ];

  test('compares the latest value with the last point at least 30 days earlier', () => {
    expect(valueChange(points, [])).toEqual({
      amount: 300,
      fraction: 0.2,
      added: 0,
      removed: 0,
    });
  });

  test('counts the pairs added and removed since that point, not before it', () => {
    expect(valueChange(points, events)).toMatchObject({ added: 2, removed: 1 });
    expect(valueChange(points, events, 70)).toMatchObject({ added: 2, removed: 1 });
  });

  test('is null when the history is too short or empty', () => {
    expect(valueChange(points, events, 90)).toBeNull();
    expect(valueChange([], [])).toBeNull();
  });
});
