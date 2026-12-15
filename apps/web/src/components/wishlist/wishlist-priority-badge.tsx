import type { WishlistPriority } from '@kixvault/shared';
import { cn } from '@/lib/utils';
import { formatWishlistPriority } from '@/lib/wishlist';

type WishlistPriorityBadgeProps = {
  priority: WishlistPriority;
  className?: string;
};

const LEVEL: Record<WishlistPriority, number> = { low: 1, medium: 2, high: 3 };

const TONE: Record<WishlistPriority, string> = {
  // The accent is reserved for the grails you want most. Its foreground is chosen per theme.
  high: 'bg-primary text-primary-foreground',
  medium: 'bg-muted text-foreground',
  low: 'bg-card text-muted-foreground ring-1 ring-border',
};

/**
 * Priority pill: three bars that fill up with urgency, so the level reads from the shape and
 * not only the color, plus the label. High priority takes the accent.
 */
export function WishlistPriorityBadge({ priority, className }: WishlistPriorityBadgeProps) {
  const level = LEVEL[priority] ?? LEVEL.medium;

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2 text-xs font-medium',
        TONE[priority] ?? TONE.medium,
        className,
      )}
    >
      <span aria-hidden className="flex h-3 items-end gap-0.5">
        {[1, 2, 3].map((bar) => (
          <span
            key={bar}
            className={cn('w-[3px] rounded-full bg-current', bar > level && 'opacity-30')}
            style={{ height: `${bar * 4}px` }}
          />
        ))}
      </span>
      {formatWishlistPriority(priority)}
    </span>
  );
}
