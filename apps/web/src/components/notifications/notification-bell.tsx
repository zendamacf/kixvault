import type { Notification } from '@kixvault/shared';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Bell } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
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
  getNotificationTarget,
  type NotificationTarget,
  useMarkNotificationsRead,
} from '@/lib/notifications';
import { notificationsQueryOptions } from '@/lib/queries';
import { cn } from '@/lib/utils';
import { UnwornPairsDialog } from './unworn-pairs-dialog';

const THUMBNAIL_CLASS = 'size-10 shrink-0 rounded-lg bg-card p-0.5 ring-1 ring-border';

/** The pair image for a notification. A bundle shows its first pair and how many more it has. */
function NotificationImage({
  notification,
  target,
}: {
  notification: Notification;
  target: Exclude<NotificationTarget, { kind: 'summary' }>;
}) {
  const thumbnail = (
    <SneakerThumbnail
      imageUrl={notification.images[0]?.url ?? null}
      alt=""
      className={THUMBNAIL_CLASS}
    />
  );

  if (target.kind === 'sneaker' || target.sneakerIds.length < 2) {
    return thumbnail;
  }

  return (
    <span className="relative shrink-0">
      {thumbnail}
      {/* The title already gives the count, so screen readers skip the badge. */}
      <span
        aria-hidden
        className="absolute -right-1.5 -bottom-1.5 rounded-full bg-foreground px-1.5 py-0.5 text-[0.625rem] font-semibold leading-none text-background ring-2 ring-popover"
      >
        +{target.sneakerIds.length - 1}
      </span>
    </span>
  );
}

/** Header bell with an unread badge and a dropdown of the latest notifications. */
export function NotificationBell() {
  const { t } = useTranslation();
  const { data, isError } = useQuery(notificationsQueryOptions);
  const markRead = useMarkNotificationsRead();
  const [pairsDialogIds, setPairsDialogIds] = useState<string[] | null>(null);

  const unreadCount = data?.unreadCount ?? 0;
  const items = (data?.notifications ?? []).flatMap((notification) => {
    const content = getNotificationContent(notification);
    return content
      ? [{ notification, ...content, target: getNotificationTarget(notification) }]
      : [];
  });

  return (
    <>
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
          onCloseAutoFocus={(event) => {
            // The pairs dialog takes focus. Returning it to the bell would close the dialog.
            if (pairsDialogIds) event.preventDefault();
          }}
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
            items.map(({ notification, title, body, target }) => {
              const unread = notification.readAt === null;
              const markItemRead = () => {
                if (unread) markRead.mutate(notification.id);
              };

              const content: ReactNode = (
                <>
                  <span
                    className={cn(
                      'mt-1.5 size-2 shrink-0 rounded-full',
                      unread ? 'bg-primary' : 'bg-transparent',
                    )}
                  >
                    {unread ? <span className="sr-only">{t('notifications.unread')}</span> : null}
                  </span>
                  {target && target.kind !== 'summary' ? (
                    <NotificationImage notification={notification} target={target} />
                  ) : null}
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className={cn('text-sm', unread ? 'font-semibold' : 'font-medium')}>
                      {title}
                    </span>
                    <span className="text-sm text-muted-foreground">{body}</span>
                    <time
                      dateTime={notification.createdAt}
                      className="text-xs text-muted-foreground"
                    >
                      {formatRelativeTime(notification.createdAt)}
                    </time>
                  </span>
                </>
              );
              const className = 'items-start gap-3 px-2 py-2.5';

              if (target?.kind === 'sneaker') {
                return (
                  <DropdownMenuItem
                    key={notification.id}
                    asChild
                    className={cn(className, 'cursor-pointer')}
                    onSelect={markItemRead}
                  >
                    <Link to="/sneakers/$sneakerId" params={{ sneakerId: target.sneakerId }}>
                      {content}
                    </Link>
                  </DropdownMenuItem>
                );
              }

              if (target?.kind === 'summary') {
                return (
                  <DropdownMenuItem
                    key={notification.id}
                    asChild
                    className={cn(className, 'cursor-pointer')}
                    onSelect={markItemRead}
                  >
                    <Link to="/summaries/$month" params={{ month: target.month }}>
                      {content}
                    </Link>
                  </DropdownMenuItem>
                );
              }

              if (target?.kind === 'pairs') {
                return (
                  <DropdownMenuItem
                    key={notification.id}
                    className={cn(className, 'cursor-pointer')}
                    onSelect={() => {
                      markItemRead();
                      setPairsDialogIds(target.sneakerIds);
                    }}
                  >
                    {content}
                  </DropdownMenuItem>
                );
              }

              return (
                <DropdownMenuItem
                  key={notification.id}
                  className={className}
                  onSelect={(event) => {
                    // Keep the menu open so the item visibly turns read.
                    event.preventDefault();
                    markItemRead();
                  }}
                >
                  {content}
                </DropdownMenuItem>
              );
            })
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <UnwornPairsDialog
        open={pairsDialogIds !== null}
        onOpenChange={(open) => {
          if (!open) setPairsDialogIds(null);
        }}
        sneakerIds={pairsDialogIds ?? []}
      />
    </>
  );
}
