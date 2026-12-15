import { afterEach, describe, expect, it } from 'bun:test';
import {
  evaluateMilestones,
  loadMilestones,
  type MilestoneRecord,
  saveMilestones,
} from '@/lib/milestones';

const stats = (count: number, totalMarketValue: number | null = 0) => ({
  count,
  totalMarketValue,
});

describe('evaluateMilestones', () => {
  it('only learns where the user is on a first visit, so nothing fires', () => {
    const result = evaluateMilestones(null, stats(30, 6_000));

    expect(result).toEqual({ record: { pairs: 25, value: 5_000 }, pairs: null, value: null });
  });

  it('records zero for a brand new collection', () => {
    expect(evaluateMilestones(null, stats(0, null)).record).toEqual({ pairs: 0, value: 0 });
  });

  it('fires when the pair count first reaches a milestone', () => {
    const record: MilestoneRecord = { pairs: 0, value: 0 };

    expect(evaluateMilestones(record, stats(9)).pairs).toBeNull();

    const result = evaluateMilestones(record, stats(10));

    expect(result.pairs).toBe(10);
    expect(result.record.pairs).toBe(10);
  });

  it('does not repeat a milestone, even after dropping below and coming back', () => {
    const afterTen = evaluateMilestones({ pairs: 0, value: 0 }, stats(10)).record;
    const dropped = evaluateMilestones(afterTen, stats(9));

    expect(dropped.pairs).toBeNull();
    expect(dropped.record.pairs).toBe(10);
    expect(evaluateMilestones(dropped.record, stats(10)).pairs).toBeNull();
  });

  it('celebrates only the highest when several are passed at once', () => {
    const result = evaluateMilestones({ pairs: 0, value: 0 }, stats(30, 6_000));

    expect(result.pairs).toBe(25);
    expect(result.value).toBe(5_000);
  });

  it('fires value milestones on round thresholds, not on small moves', () => {
    const record: MilestoneRecord = { pairs: 0, value: 2_500 };

    expect(evaluateMilestones(record, stats(5, 4_999)).value).toBeNull();
    expect(evaluateMilestones(record, stats(5, 5_000)).value).toBe(5_000);
  });

  it('keeps the record when the value drops, so a recovery does not fire again', () => {
    const result = evaluateMilestones({ pairs: 0, value: 5_000 }, stats(5, 3_000));

    expect(result.value).toBeNull();
    expect(result.record.value).toBe(5_000);
  });

  it('treats a missing market value as zero', () => {
    expect(evaluateMilestones({ pairs: 0, value: 0 }, stats(5, null)).value).toBeNull();
  });
});

describe('milestone storage', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('returns null when nothing is stored, and what was saved after that', () => {
    expect(loadMilestones('user-1')).toBeNull();
    expect(saveMilestones('user-1', { pairs: 10, value: 1_000 })).toBe(true);
    expect(loadMilestones('user-1')).toEqual({ pairs: 10, value: 1_000 });
  });

  it('keeps each user separate', () => {
    saveMilestones('user-1', { pairs: 10, value: 0 });

    expect(loadMilestones('user-2')).toBeNull();
  });

  it('treats unreadable data as a first visit', () => {
    window.localStorage.setItem('kixvault:milestones:user-1', '{not json');
    expect(loadMilestones('user-1')).toBeUndefined();

    window.localStorage.setItem('kixvault:milestones:user-1', JSON.stringify({ pairs: 'ten' }));
    expect(loadMilestones('user-1')).toBeNull();
  });

  it('reports unavailable storage so callers do not celebrate', () => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage');

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('blocked');
      },
    });

    try {
      expect(loadMilestones('user-1')).toBeUndefined();
      expect(saveMilestones('user-1', { pairs: 1, value: 1 })).toBe(false);
    } finally {
      if (original) Object.defineProperty(window, 'localStorage', original);
    }
  });
});
