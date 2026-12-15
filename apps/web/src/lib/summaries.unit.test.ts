import { describe, expect, test } from 'bun:test';
import { formatSummaryDay, formatSummaryMonth, valueBridge } from './summaries';

describe('formatSummaryMonth', () => {
  test('formats the month with or without the year', () => {
    expect(formatSummaryMonth('2026-11')).toBe('November 2026');
    expect(formatSummaryMonth('2027-01', { year: false })).toBe('January');
  });
});

describe('formatSummaryDay', () => {
  test('formats a day of the month', () => {
    expect(formatSummaryDay('2026-11', 3)).toBe('November 3');
  });
});

describe('valueBridge', () => {
  test('adds up from the start to the end value', () => {
    const bridge = valueBridge({
      start: 340,
      end: 480,
      heldChange: -20,
      addedValue: 300,
      retiredStartValue: 140,
    });

    expect(bridge).toMatchObject({ start: 340, end: 480, other: 0 });
  });

  test('puts what the steps do not explain in other changes', () => {
    // A pair that got its first price mid-month is in the end value but in no step.
    const bridge = valueBridge({
      start: 500,
      end: 650,
      heldChange: 20,
      addedValue: null,
      retiredStartValue: null,
    });

    expect(bridge.other).toBe(130);
  });

  test('ignores a difference that rounds to nothing', () => {
    const bridge = valueBridge({
      start: 100,
      end: 100.4,
      heldChange: null,
      addedValue: null,
      retiredStartValue: null,
    });

    expect(bridge.other).toBe(0);
  });
});
