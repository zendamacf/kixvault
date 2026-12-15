import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { PAIR_LINK_CLASS, PairTile } from '@/components/sneakers/pair-tile';
import { sneakerTitle } from '@/components/sneakers/sneaker-name';
import { WishlistPriorityBadge } from '@/components/wishlist/wishlist-priority-badge';
import type { WishlistItem } from '@/lib/queries';
import { formatSize } from '@/lib/sizes';
import { formatCurrency, formatDate } from '@/lib/utils';
import { getUpcomingRelease } from '@/lib/wishlist';

type WishlistCardProps = {
  item: WishlistItem;
};

/**
 * Shoe tile for a grail, with its priority on the image, its market price (or the range across
 * all sizes when no size is set) and the release date when it has not dropped yet.
 */
export function WishlistCard({ item }: WishlistCardProps) {
  const { t } = useTranslation();
  const title = sneakerTitle(item.brand, item.model);
  const subtitle = item.nickname ? `"${item.nickname}"` : item.colorway || t('common.noColorway');
  const release = getUpcomingRelease(item.releaseDate);

  return (
    <Link to="/grails/$itemId/edit" params={{ itemId: item.id }} className={PAIR_LINK_CLASS}>
      <PairTile
        imageUrl={item.imageUrl}
        alt={title}
        brand={item.brand}
        model={item.model}
        subtitle={subtitle}
        wrapTitle
        overlay={
          <WishlistPriorityBadge priority={item.priority} className="absolute top-3 left-3" />
        }
      >
        <GrailPrice item={item} />
        {release ? (
          <p className="pt-1 text-sm font-medium">
            {t('wishlist.card.releases', { date: formatDate(release) })}
          </p>
        ) : null}
      </PairTile>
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
