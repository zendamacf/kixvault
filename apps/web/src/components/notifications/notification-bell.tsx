import { useQuery } from '@tanstack/react-query';
import { Bell } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  formatRelativeTime,
  getNotificationContent,
  useMarkNotificationsRead,
} from '@/lib/notifications';
import { notificationsQueryOptions } from '@/lib/queries';
import { cn } from '@/lib/utils';

/** Header bell with an unread badge and a dropdown of the latest notifications. */
export function NotificationBell() {
  const { t } = useTranslation();
  const { data, isError } = useQuery(notificationsQueryOptions);
  const markRead = useMarkNotificationsRead();

  const unreadCount = data?.unreadCount ?? 0;
  const items = (data?.notifications ?? []).flatMap((notification) => {
    const content = getNotificationContent(notification);
    return content ? [{ ...notification, ...content }] : [];
  });

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        type="button"
        className="relative inline-flex size-9 items-center justify-center rounded-full text-chrome-foreground transition-colors hover:bg-chrome-foreground/12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        aria-label={
          unreadCount > 0
            ? t('notifications.triggerUnread', { count: unreadCount })
            : t('notifications.trigger')
        }
      >
        <Bell className="size-5" aria-hidden />
        {unreadCount > 0 ? (
          <span
            aria-hidden
            className="absolute -top-0.5 -right-0.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-bold leading-none text-primary-foreground ring-2 ring-chrome"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        collisionPadding={8}
        className="max-h-[min(28rem,var(--radix-dropdown-menu-content-available-height))] w-[min(22rem,calc(100vw-1rem))]"
      >
        <div className="flex items-center justify-between gap-2">
          <DropdownMenuLabel className="text-sm font-medium">
            {t('notifications.title')}
          </DropdownMenuLabel>
          {unreadCount > 0 ? (
            <DropdownMenuItem
              className="px-2 text-xs font-medium text-muted-foreground"
              onSelect={(event) => {
                event.preventDefault();
                markRead.mutate(undefined);
              }}
              disabled={markRead.isPending}
            >
              {t('notifications.markAllRead')}
            </DropdownMenuItem>
          ) : null}
        </div>
        <DropdownMenuSeparator />
        {items.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {isError ? t('errors.loadNotifications') : t('notifications.empty')}
          </p>
        ) : (
          items.map((item) => {
            const unread = item.readAt === null;

            return (
              <DropdownMenuItem
                key={item.id}
                className="items-start gap-3 px-2 py-2.5"
                onSelect={(event) => {
                  // Keep the menu open so the item visibly turns read.
                  event.preventDefault();
                  if (unread) markRead.mutate(item.id);
                }}
              >
                <span
                  className={cn(
                    'mt-1.5 size-2 shrink-0 rounded-full',
                    unread ? 'bg-primary' : 'bg-transparent',
                  )}
                >
                  {unread ? <span className="sr-only">{t('notifications.unread')}</span> : null}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={cn('text-sm', unread ? 'font-semibold' : 'font-medium')}>
                    {item.title}
                  </span>
                  <span className="text-sm text-muted-foreground">{item.body}</span>
                  <time dateTime={item.createdAt} className="text-xs text-muted-foreground">
                    {formatRelativeTime(item.createdAt)}
                  </time>
                </span>
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
