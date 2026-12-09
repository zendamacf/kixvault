import { describe, expect, test } from 'bun:test';
import { formatSize, formatSizeSystem } from './sizes';

describe('formatSize', () => {
  test("adds a suffix for women's and youth sizes only", () => {
    expect(formatSize(10)).toBe('10');
    expect(formatSize(10.5, 'mens')).toBe('10.5');
    expect(formatSize(8, 'womens')).toBe('8W');
    expect(formatSize(5.5, 'youth')).toBe('5.5Y');
  });

  test('spells the system out in the long form', () => {
    expect(formatSize(10, 'mens', { long: true })).toBe('10');
    expect(formatSize(8, 'womens', { long: true })).toBe("8 (Women's)");
    expect(formatSize(5, 'youth', { long: true })).toBe('5 (Youth)');
  });
});

describe('formatSizeSystem', () => {
  test('names each system', () => {
    expect(formatSizeSystem('mens')).toBe("Men's");
    expect(formatSizeSystem('womens')).toBe("Women's");
    expect(formatSizeSystem('youth')).toBe('Youth');
  });
});
