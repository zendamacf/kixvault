import { notifications } from '@kixvault/db';
import {
  NOTIFICATION_RETENTION_MONTHS,
  type Notification,
  type NotificationData,
  type NotificationImage,
  type NotificationType,
} from '@kixvault/shared';
import { and, count, desc, eq, isNull, lt, sql } from 'drizzle-orm';
import { db } from './db';
import { buildSneakerImagePublicUrl } from './sneaker-image-urls';
import { getPrimaryImagesForSneakerIds } from './sneaker-images';

/** The bell shows one image per notification: the pair, or the first pair of a bundle. */
const MAX_IMAGES_PER_NOTIFICATION = 1;

/** IDs of the pairs a notification is about, in display order. */
export function getNotificationSneakerIds(type: string, data: Record<string, unknown>): string[] {
  if (type === 'wear_reminder' && typeof data.sneakerId === 'string') {
    return [data.sneakerId];
  }

  if (type === 'wear_reminder_bundle' && Array.isArray(data.sneakerIds)) {
    return data.sneakerIds
      .filter((id): id is string => typeof id === 'string')
      .slice(0, MAX_IMAGES_PER_NOTIFICATION);
  }

  return [];
}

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

  const sneakerIdsByNotification = new Map(
    rows.map((row) => [row.id, getNotificationSneakerIds(row.type, row.data)]),
  );
  // Look up images now, not when the notification is sent: the primary image can change.
  // Pairs deleted since then have no image, and the web shows its placeholder.
  const imagesBySneakerId = await getPrimaryImagesForSneakerIds([
    ...new Set([...sneakerIdsByNotification.values()].flat()),
  ]);

  return {
    notifications: rows.map((row) => ({
      id: row.id,
      type: row.type as NotificationType,
      data: row.data,
      images: (sneakerIdsByNotification.get(row.id) ?? []).flatMap(
        (sneakerId): NotificationImage[] => {
          const image = imagesBySneakerId.get(sneakerId);
          return image ? [{ sneakerId, url: buildSneakerImagePublicUrl(image) }] : [];
        },
      ),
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
