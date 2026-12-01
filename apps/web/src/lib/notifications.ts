import {
  type Notification,
  type NotificationType,
  notificationDataSchemas,
} from '@kixvault/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getActiveLocale, i18n } from '@/i18n';
import { api } from '@/lib/api';
import { formatSummaryMonth } from '@/lib/summaries';
import { formatDate } from '@/lib/utils';
import { parseIsoDate } from '@/lib/wears';

type NotificationContent = { title: string; body: string };

/** What happens when a notification is selected. */
export type NotificationTarget =
  | { kind: 'sneaker'; sneakerId: string }
  | { kind: 'pairs'; sneakerIds: string[] }
  | { kind: 'summary'; month: string };

/**
 * Text for each notification type. The mapped type makes TypeScript fail
 * until a new type in `@kixvault/shared` has an entry here.
 */
const contentByType: {
  [T in NotificationType]: (data: Notification['data']) => NotificationContent | null;
} = {
  welcome: () => ({
    title: i18n.t('notifications.types.welcome.title'),
    body: i18n.t('notifications.types.welcome.body'),
  }),
  wear_reminder: (data) => {
    const parsed = notificationDataSchemas.wear_reminder.safeParse(data);
    if (!parsed.success) return null;

    const { label, lastWornOn } = parsed.data;
    return {
      title: i18n.t('notifications.types.wear_reminder.title', { label }),
      body: lastWornOn
        ? i18n.t('notifications.types.wear_reminder.body', {
            date: formatDate(parseIsoDate(lastWornOn)),
          })
        : i18n.t('notifications.types.wear_reminder.bodyNeverWorn'),
    };
  },
  wear_reminder_bundle: (data) => {
    const parsed = notificationDataSchemas.wear_reminder_bundle.safeParse(data);
    if (!parsed.success) return null;

    return {
      title: i18n.t('notifications.types.wear_reminder_bundle.title', {
        count: parsed.data.sneakerIds.length,
      }),
      body: i18n.t('notifications.types.wear_reminder_bundle.body'),
    };
  },
  monthly_summary: (data) => {
    const parsed = notificationDataSchemas.monthly_summary.safeParse(data);
    if (!parsed.success) return null;

    const month = formatSummaryMonth(parsed.data.month, { year: false });
    return {
      title: i18n.t('notifications.types.monthly_summary.title', { month }),
      body: i18n.t('notifications.types.monthly_summary.body', { month }),
    };
  },
};

/** The page or list a notification opens, or null when it opens nothing. */
export function getNotificationTarget(notification: Notification): NotificationTarget | null {
  if (notification.type === 'wear_reminder') {
    const parsed = notificationDataSchemas.wear_reminder.safeParse(notification.data);
    return parsed.success ? { kind: 'sneaker', sneakerId: parsed.data.sneakerId } : null;
  }

  if (notification.type === 'wear_reminder_bundle') {
    const parsed = notificationDataSchemas.wear_reminder_bundle.safeParse(notification.data);
    return parsed.success ? { kind: 'pairs', sneakerIds: parsed.data.sneakerIds } : null;
  }

  if (notification.type === 'monthly_summary') {
    const parsed = notificationDataSchemas.monthly_summary.safeParse(notification.data);
    return parsed.success ? { kind: 'summary', month: parsed.data.month } : null;
  }

  return null;
}

/** Title and body for a notification, or null for a type this app version does not know. */
export function getNotificationContent(notification: Notification): NotificationContent | null {
  return contentByType[notification.type]?.(notification.data) ?? null;
}

const RELATIVE_UNITS: Array<[Intl.RelativeTimeFormatUnit, number]> = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/** "5 minutes ago", "yesterday", "now". */
export function formatRelativeTime(value: string, now: Date = new Date()): string {
  const seconds = Math.round((new Date(value).getTime() - now.getTime()) / 1000);
  const format = new Intl.RelativeTimeFormat(getActiveLocale(), { numeric: 'auto' });

  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) {
      return format.format(Math.round(seconds / size), unit);
    }
  }

  return format.format(0, 'second');
}

/** Marks one notification as read, or all of them when no id is given. */
export function useMarkNotificationsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id?: string) => {
      const response = id
        ? await api.api.notifications[':id'].read.$post({ param: { id } })
        : await api.api.notifications['read-all'].$post();

      if (!response.ok) {
        throw new Error(i18n.t('errors.markNotificationsRead'));
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
    onError: (error) => toast.error(error.message),
  });
}
