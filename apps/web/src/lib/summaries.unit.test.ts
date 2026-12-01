import { describe, expect, test } from 'bun:test';
import { formatSummaryMonth } from './summaries';

describe('formatSummaryMonth', () => {
  test('formats the month with or without the year', () => {
    expect(formatSummaryMonth('2026-11')).toBe('November 2026');
    expect(formatSummaryMonth('2027-01', { year: false })).toBe('January');
  });
});
