import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { WishlistPriorityBadge } from '@/components/wishlist/wishlist-priority-badge';
import type { WishlistItem } from '@/lib/queries';
import { formatSize } from '@/lib/sizes';
import { formatCurrency } from '@/lib/utils';

type WishlistCardProps = {
  item: WishlistItem;
};

/**
 * Shoe tile for a grail, with its priority on the image, its market price (or the range across
 * all sizes when no size is set) and any notes underneath.
 */
export function WishlistCard({ item }: WishlistCardProps) {
  const { t } = useTranslation();
  const title = `${item.brand} ${item.model}`;
  const subtitle = item.nickname ? `"${item.nickname}"` : item.colorway || t('common.noColorway');

  return (
    <Link
      to="/grails/$itemId/edit"
      params={{ itemId: item.id }}
      className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
    >
      <div className="relative rounded-2xl bg-card ring-1 ring-border transition-shadow group-hover:ring-2 group-hover:ring-foreground/25">
        <SneakerThumbnail
          imageUrl={item.imageUrl}
          alt={title}
          className="aspect-[5/4] w-full rounded-none p-5"
        />
        <WishlistPriorityBadge priority={item.priority} className="absolute top-3 left-3" />
      </div>

      <div className="mt-3 space-y-1 px-1">
        <h2 className="line-clamp-2 font-heading text-base leading-snug font-semibold">
          <span className="font-normal text-muted-foreground">{item.brand}</span> {item.model}
        </h2>
        <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
        <GrailPrice item={item} />
        {item.notes ? <p className="line-clamp-2 pt-1 text-sm">{item.notes}</p> : null}
      </div>
    </Link>
  );
}

/** Market price for the grail's size, or the price range across sizes when it has none. */
function GrailPrice({ item }: WishlistCardProps) {
  const { t } = useTranslation();

  if (item.targetSize != null) {
    return (
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-2">
        {item.currentMarketPrice != null ? (
          <p className="font-heading text-xl leading-none font-semibold tracking-tight whitespace-nowrap">
            {formatCurrency(item.currentMarketPrice)}
          </p>
        ) : null}
        <p className="ml-auto text-sm whitespace-nowrap text-muted-foreground">
          {t('wishlist.card.size', {
            size: formatSize(item.targetSize, item.targetSizeSystem),
          })}
        </p>
      </div>
    );
  }

  if (item.priceRange) {
    return (
      <p className="pt-2 font-heading text-base leading-tight font-semibold tracking-tight">
        {t('wishlist.card.priceRange', {
          low: formatCurrency(item.priceRange.low),
          high: formatCurrency(item.priceRange.high),
        })}
      </p>
    );
  }

  return null;
}
