import { z } from 'zod';
import { summaryMonthSchema } from './monthly-summary';

/**
 * Data stored with each notification type. The API stores only the type and this data;
 * the web app renders the text from its i18n catalog. Add a type here, then its text
 * in `apps/web/src/lib/notifications.ts` and `apps/web/src/i18n/locales/en.json`.
 */
export const notificationDataSchemas = {
  welcome: z.object({}),
  /** One pair the user has not worn for their reminder period. */
  wear_reminder: z.object({
    sneakerId: z.string().uuid(),
    /** Brand and model when the reminder was sent, so the text still reads well if the pair changes. */
    label: z.string(),
    /** YYYY-MM-DD, or null when the pair was never worn. */
    lastWornOn: z.string().nullable(),
  }),
  /** More than `WEAR_REMINDER_BUNDLE_THRESHOLD` pairs at once, sent as one notification. */
  wear_reminder_bundle: z.object({
    sneakerIds: z.array(z.string().uuid()).min(1),
  }),
  /** Links to the summary page for `month` (`YYYY-MM`). */
  monthly_summary: z.object({ month: summaryMonthSchema }),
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

/** Primary image of a pair that a notification is about. */
export type NotificationImage = {
  sneakerId: string;
  url: string;
};

export type Notification = {
  id: string;
  type: NotificationType;
  data: Record<string, unknown>;
  /** Image of the pair a wear reminder is about, or of a bundle's first pair. Empty for other types. */
  images: NotificationImage[];
  createdAt: string;
  readAt: string | null;
};

/** Notifications older than this are deleted by the daily prune job. */
export const NOTIFICATION_RETENTION_MONTHS = 3;

/** Default number of days without a wear before a pair gets a reminder. */
export const WEAR_REMINDER_DEFAULT_DAYS = 90;
export const WEAR_REMINDER_MIN_DAYS = 14;
export const WEAR_REMINDER_MAX_DAYS = 365;

/** When more pairs than this are due at once, the user gets one bundled notification. */
export const WEAR_REMINDER_BUNDLE_THRESHOLD = 3;
