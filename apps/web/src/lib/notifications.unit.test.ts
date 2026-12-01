import { describe, expect, test } from 'bun:test';
import type { Notification } from '@kixvault/shared';
import { formatRelativeTime, getNotificationContent } from './notifications';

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
    createdAt: now.toISOString(),
    readAt: null,
  };

  test('renders known types from the catalog', () => {
    expect(getNotificationContent(base)?.title).toBe('Welcome to KixVault');
  });

  test('returns null for unknown types', () => {
    expect(getNotificationContent({ ...base, type: 'retired' as Notification['type'] })).toBeNull();
  });
});
