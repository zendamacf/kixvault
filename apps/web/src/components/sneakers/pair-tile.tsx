import type { ReactNode } from 'react';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { cn } from '@/lib/utils';

/** Classes for the link that wraps a tile, so every card gets the same focus ring. */
export const PAIR_LINK_CLASS =
  'group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background';

type PairTileProps = {
  imageUrl: string | null;
  alt: string;
  brand: string;
  model: string;
  subtitle: string;
  /** Sits on the image, such as a priority badge. */
  overlay?: ReactNode;
  /** Sits after the subtitle, such as a Rep badge. */
  subtitleAddon?: ReactNode;
  /** Allow the title to wrap to two lines instead of truncating. */
  wrapTitle?: boolean;
  /** The card's own details under the subtitle, such as prices. */
  children?: ReactNode;
};

/**
 * The shoe plinth and caption shared by the collection and grail cards. It has no link of its
 * own: wrap it in a `Link` with `PAIR_LINK_CLASS` so the whole tile is one target.
 */
export function PairTile({
  imageUrl,
  alt,
  brand,
  model,
  subtitle,
  overlay,
  subtitleAddon,
  wrapTitle = false,
  children,
}: PairTileProps) {
  return (
    <>
      <div className="relative rounded-2xl bg-card ring-1 ring-border transition-shadow group-hover:ring-2 group-hover:ring-foreground/25">
        <SneakerThumbnail
          imageUrl={imageUrl}
          alt={alt}
          className="aspect-[5/4] w-full rounded-none p-5"
        />
        {overlay}
      </div>

      <div className="mt-3 space-y-0.5 px-1">
        <h2
          className={cn(
            'font-heading text-base leading-snug font-semibold',
            wrapTitle ? 'line-clamp-2' : 'truncate',
          )}
        >
          <span className="font-normal text-muted-foreground">{brand}</span> {model}
        </h2>
        <div className="flex min-w-0 items-center gap-2">
          <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
          {subtitleAddon}
        </div>
        {children}
      </div>
    </>
  );
}
