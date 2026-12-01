import { notifications } from '@kixvault/db';
import {
  NOTIFICATION_RETENTION_MONTHS,
  type Notification,
  type NotificationData,
  type NotificationType,
} from '@kixvault/shared';
import { and, count, desc, eq, isNull, lt, sql } from 'drizzle-orm';
import { db } from './db';

/** Creates a notification for a user. Jobs and routes call this; the web app renders it. */
export async function createNotification<T extends NotificationType>(
  userId: string,
  type: T,
  data: NotificationData<T>,
): Promise<void> {
  await db.insert(notifications).values({ userId, type, data });
}

/** The user's notifications, newest first, plus their unread count. */
export async function listNotificationsForUser(
  userId: string,
  options: { limit: number; offset: number },
): Promise<{ notifications: Notification[]; unreadCount: number }> {
  const [rows, [unread]] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(options.limit)
      .offset(options.offset),
    db
      .select({ value: count() })
      .from(notifications)
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt))),
  ]);

  return {
    notifications: rows.map((row) => ({
      id: row.id,
      type: row.type as NotificationType,
      data: row.data,
      createdAt: row.createdAt.toISOString(),
      readAt: row.readAt?.toISOString() ?? null,
    })),
    unreadCount: unread?.value ?? 0,
  };
}

/** Marks one of the user's notifications as read. Returns false when it does not exist. */
export async function markNotificationRead(userId: string, id: string): Promise<boolean> {
  // COALESCE keeps the first read time, so marking it again is still a success.
  const rows = await db
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, id), eq(notifications.userId, userId)))
    .returning({ id: notifications.id });

  return rows.length > 0;
}

/** Marks all of the user's unread notifications as read. */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}

export function getNotificationRetentionCutoff(now = new Date()): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - NOTIFICATION_RETENTION_MONTHS);
  return cutoff;
}

/** Deletes notifications older than the retention window. Returns how many were deleted. */
export async function pruneOldNotifications(now = new Date()): Promise<number> {
  const rows = await db
    .delete(notifications)
    .where(lt(notifications.createdAt, getNotificationRetentionCutoff(now)))
    .returning({ id: notifications.id });

  return rows.length;
}
