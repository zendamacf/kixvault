import { z } from 'zod';

/**
 * Data stored with each notification type. The API stores only the type and this data;
 * the web app renders the text from its i18n catalog. Add a type here, then its text
 * in `apps/web/src/lib/notifications.ts` and `apps/web/src/i18n/locales/en.json`.
 */
export const notificationDataSchemas = {
  welcome: z.object({}),
} as const;

export type NotificationType = keyof typeof notificationDataSchemas;
export type NotificationData<T extends NotificationType> = z.infer<
  (typeof notificationDataSchemas)[T]
>;

export const listNotificationsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const notificationIdParamSchema = z.object({ id: z.string().uuid() });

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;

export type Notification = {
  id: string;
  type: NotificationType;
  data: Record<string, unknown>;
  createdAt: string;
  readAt: string | null;
};

/** Notifications older than this are deleted by the daily prune job. */
export const NOTIFICATION_RETENTION_MONTHS = 3;
