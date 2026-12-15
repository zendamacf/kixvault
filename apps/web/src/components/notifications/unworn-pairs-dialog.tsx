import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { SneakerName } from '@/components/sneakers/sneaker-name';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { type Sneaker, sneakersQueryOptions } from '@/lib/queries';
import { formatSize } from '@/lib/sizes';
import { formatDate } from '@/lib/utils';
import { parseIsoDate } from '@/lib/wears';

type UnwornPairsDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pairs from a bundled wear reminder, in the order to show them. */
  sneakerIds: string[];
};

/** Lists the pairs of a bundled wear reminder. Each row opens that pair's page. */
export function UnwornPairsDialog({ open, onOpenChange, sneakerIds }: UnwornPairsDialogProps) {
  const { t } = useTranslation();
  const { data, isLoading, isError } = useQuery({ ...sneakersQueryOptions({}), enabled: open });

  // Pairs retired or deleted since the reminder are not in the active list, so they drop out.
  const pairs = useMemo(() => {
    const byId = new Map(((data?.sneakers ?? []) as Sneaker[]).map((pair) => [pair.id, pair]));
    return sneakerIds.flatMap((id) => byId.get(id) ?? []);
  }, [data, sneakerIds]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-4 sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('notifications.unwornPairs.title')}</DialogTitle>
          <DialogDescription>{t('notifications.unwornPairs.description')}</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="space-y-2" aria-hidden>
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-14 w-full rounded-xl" />
          </div>
        ) : null}

        {!isLoading && pairs.length === 0 ? (
          <p className="px-2 py-6 text-center text-sm text-muted-foreground">
            {isError
              ? t('notifications.unwornPairs.loadError')
              : t('notifications.unwornPairs.empty')}
          </p>
        ) : null}

        {pairs.length > 0 ? (
          <ul
            aria-label={t('notifications.unwornPairs.listLabel')}
            className="-mx-1 max-h-80 space-y-0.5 overflow-y-auto px-1"
          >
            {pairs.map((pair) => (
              <li key={pair.id}>
                <Link
                  to="/sneakers/$sneakerId"
                  params={{ sneakerId: pair.id }}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                >
                  <SneakerThumbnail
                    imageUrl={pair.primaryImage?.url ?? null}
                    alt=""
                    className="size-12 shrink-0 rounded-lg bg-card p-1 ring-1 ring-border"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      <SneakerName brand={pair.brand} model={pair.model} />
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {pair.nickname
                        ? `"${pair.nickname}"`
                        : pair.colorway || t('common.noColorway')}
                      {' · '}
                      {t('common.size', { size: formatSize(pair.size, pair.sizeSystem) })}
                    </p>
                  </div>
                  <p className="shrink-0 text-right text-xs text-muted-foreground">
                    {pair.lastWornOn
                      ? t('notifications.unwornPairs.lastWorn', {
                          date: formatDate(parseIsoDate(pair.lastWornOn)),
                        })
                      : t('notifications.unwornPairs.neverWorn')}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
