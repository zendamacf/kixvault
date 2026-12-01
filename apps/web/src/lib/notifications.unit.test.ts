import { describe, expect, test } from 'bun:test';
import type { Notification } from '@kixvault/shared';
import { formatRelativeTime, getNotificationContent, getNotificationTarget } from './notifications';

const PAIR = '22222222-2222-4222-8222-222222222222';

const now = new Date('2026-12-01T12:00:00Z');

describe('formatRelativeTime', () => {
  test('uses the largest whole unit', () => {
    expect(formatRelativeTime('2026-12-01T11:59:30Z', now)).toBe('now');
    expect(formatRelativeTime('2026-12-01T11:55:00Z', now)).toBe('5 minutes ago');
    expect(formatRelativeTime('2026-12-01T09:00:00Z', now)).toBe('3 hours ago');
    expect(formatRelativeTime('2026-11-30T12:00:00Z', now)).toBe('yesterday');
    expect(formatRelativeTime('2026-11-17T12:00:00Z', now)).toBe('2 weeks ago');
  });
});

describe('getNotificationContent', () => {
  const base: Notification = {
    id: 'n-1',
    type: 'welcome',
    data: {},
    images: [],
    createdAt: now.toISOString(),
    readAt: null,
  };

  test('renders known types from the catalog', () => {
    expect(getNotificationContent(base)?.title).toBe('Welcome to KixVault');
  });

  test('returns null for unknown types', () => {
    expect(getNotificationContent({ ...base, type: 'retired' as Notification['type'] })).toBeNull();
  });

  test('renders wear reminders with and without a last wear', () => {
    const reminder = {
      ...base,
      type: 'wear_reminder' as const,
      data: { sneakerId: PAIR, label: 'Nike Dunk Low', lastWornOn: null },
    };
    expect(getNotificationContent(reminder)).toEqual({
      title: 'Time to wear your Nike Dunk Low',
      body: 'You have not worn this pair yet.',
    });
    expect(
      getNotificationContent({ ...reminder, data: { ...reminder.data, lastWornOn: '2026-03-05' } })
        ?.body,
    ).toBe('Last worn Mar 5, 2026.');
  });

  test('counts the pairs of a bundle', () => {
    const bundle = { ...base, type: 'wear_reminder_bundle' as const, data: { sneakerIds: [PAIR] } };
    expect(getNotificationContent(bundle)?.title).toBe('1 pair needs some wear');
  });

  test('returns null for malformed data', () => {
    expect(getNotificationContent({ ...base, type: 'wear_reminder', data: {} })).toBeNull();
  });
});

describe('getNotificationTarget', () => {
  const base: Notification = {
    id: 'n-1',
    type: 'welcome',
    data: {},
    images: [],
    createdAt: now.toISOString(),
    readAt: null,
  };

  test('opens the pair page for a single reminder', () => {
    const data = { sneakerId: PAIR, label: 'Nike Dunk Low', lastWornOn: null };
    expect(getNotificationTarget({ ...base, type: 'wear_reminder', data })).toEqual({
      kind: 'sneaker',
      sneakerId: PAIR,
    });
  });

  test('opens the pair list for a bundle', () => {
    const data = { sneakerIds: [PAIR] };
    expect(getNotificationTarget({ ...base, type: 'wear_reminder_bundle', data })).toEqual({
      kind: 'pairs',
      sneakerIds: [PAIR],
    });
  });

  test('opens the summary page for a monthly summary', () => {
    const summary = { ...base, type: 'monthly_summary' as const, data: { month: '2026-11' } };
    expect(getNotificationTarget(summary)).toEqual({ kind: 'summary', month: '2026-11' });
    expect(getNotificationContent(summary)).toEqual({
      title: 'Your November recap',
      body: 'See how your collection did in November.',
    });
  });

  test('opens nothing for other types', () => {
    expect(getNotificationTarget(base)).toBeNull();
  });
});
