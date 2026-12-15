import { describe, expect, test } from 'bun:test';
import { monthlySummaryDataSchema, summaryMonthSchema } from './monthly-summary';

describe('summaryMonthSchema', () => {
  test('accepts YYYY-MM only', () => {
    expect(summaryMonthSchema.safeParse('2026-11').success).toBe(true);
    expect(summaryMonthSchema.safeParse('2026-13').success).toBe(false);
    expect(summaryMonthSchema.safeParse('2026-11-01').success).toBe(false);
  });
});

describe('monthlySummaryDataSchema', () => {
  const data = {
    marketValue: { end: 1200, heldChange: -40, addedValue: 300, retiredValue: null },
    added: [],
    retired: [],
    wears: 0,
    pairsWorn: 0,
    mostWorn: [],
  };

  test('accepts a summary with no wears', () => {
    expect(monthlySummaryDataSchema.safeParse(data).success).toBe(true);
  });

  test('fills in the fields added in version 2 for rows saved before it', () => {
    const parsed = monthlySummaryDataSchema.parse(data);
    expect(parsed.marketValue.start).toBeNull();
    expect(parsed.marketValue.heldChangeFraction).toBeNull();
    expect(parsed.previousWears).toBeNull();
    expect(parsed.dailyWears).toEqual([]);
  });

  test('rejects more than 5 most-worn pairs', () => {
    const pair = {
      sneakerId: '00000000-0000-4000-8000-000000000001',
      label: 'Nike Dunk',
      count: 1,
    };
    const mostWorn = Array.from({ length: 6 }, () => pair);
    expect(monthlySummaryDataSchema.safeParse({ ...data, mostWorn }).success).toBe(false);
  });
});
