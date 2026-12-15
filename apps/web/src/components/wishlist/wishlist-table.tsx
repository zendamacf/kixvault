import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SneakerName } from '@/components/sneakers/sneaker-name';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { WishlistPriorityBadge } from '@/components/wishlist/wishlist-priority-badge';
import { i18n } from '@/i18n';
import type { WishlistItem } from '@/lib/queries';
import { formatSize } from '@/lib/sizes';
import { cn, formatCurrency, formatDate } from '@/lib/utils';
import { getGrailPriceBounds, getUpcomingRelease } from '@/lib/wishlist';

const CELL = 'px-4 py-3 whitespace-nowrap';
const NUMERIC = 'text-right tabular-nums';

/** A single price, or "low – high" when the grail has no size. */
function formatPriceBounds({ low, high }: { low: number; high: number }) {
  return low === high
    ? formatCurrency(low)
    : i18n.t('wishlist.card.priceRange', { low: formatCurrency(low), high: formatCurrency(high) });
}

/** One row per grail for comparing them side by side. */
export function WishlistTable({ items }: { items: WishlistItem[] }) {
  const { t } = useTranslation();

  const headers: { key: string; label: string; align?: 'right' }[] = [
    { key: 'grail', label: t('grails.table.grail') },
    { key: 'priority', label: t('grails.table.priority') },
    { key: 'size', label: t('grails.table.size'), align: 'right' },
    { key: 'price', label: t('grails.table.price'), align: 'right' },
    { key: 'release', label: t('grails.table.release'), align: 'right' },
    { key: 'added', label: t('grails.table.added'), align: 'right' },
  ];

  return (
    <div className="overflow-x-auto rounded-2xl bg-card ring-1 ring-border">
      <table className="w-full min-w-[48rem] text-sm">
        <caption className="sr-only">{t('grails.pageTitle')}</caption>
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            {headers.map((header) => (
              <th
                key={header.key}
                scope="col"
                className={cn(
                  'px-4 py-3 text-sm font-normal whitespace-nowrap',
                  header.align === 'right' ? 'text-right' : 'text-left',
                )}
              >
                {header.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const subtitle = item.nickname
              ? `"${item.nickname}"`
              : item.colorway || t('common.noColorway');
            const release = getUpcomingRelease(item.releaseDate);
            const price = getGrailPriceBounds(item);

            return (
              <tr
                key={item.id}
                className="border-b border-border/60 last:border-b-0 hover:bg-muted/40"
              >
                <td className={cn(CELL, 'w-full max-w-0')}>
                  <Link
                    to="/grails/$itemId/edit"
                    params={{ itemId: item.id }}
                    className="flex items-center gap-4 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <SneakerThumbnail
                      imageUrl={item.imageUrl}
                      alt=""
                      className="h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-lg bg-muted/60 object-contain p-1"
                    />
                    <span className="min-w-0">
                      <span className="block truncate font-heading text-base font-semibold">
                        <SneakerName brand={item.brand} model={item.model} />
                      </span>
                      <span className="block truncate text-muted-foreground">{subtitle}</span>
                    </span>
                  </Link>
                </td>
                <td className={CELL}>
                  <WishlistPriorityBadge priority={item.priority} className="bg-muted" />
                </td>
                <td className={cn(CELL, NUMERIC, 'text-muted-foreground')}>
                  {item.targetSize != null
                    ? formatSize(item.targetSize, item.targetSizeSystem)
                    : t('common.emptyValue')}
                </td>
                <td className={cn(CELL, NUMERIC)}>
                  {price ? formatPriceBounds(price) : t('common.emptyValue')}
                </td>
                <td className={cn(CELL, NUMERIC, 'text-muted-foreground')}>
                  {release ? formatDate(release) : t('common.emptyValue')}
                </td>
                <td className={cn(CELL, NUMERIC, 'text-muted-foreground')}>
                  {formatDate(item.createdAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
