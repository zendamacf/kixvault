import { cn } from '@/lib/utils';
import { type CalendarWear, wasWearJustLogged } from '@/lib/wears';

/** Wearing two pairs in one day is rare, so a day shows at most two images. */
export const MAX_THUMBNAILS = 2;

/** Worn days are raised and tinted with the colorway's accent. */
export const WORN_SURFACE =
  'bg-linear-to-t from-primary/15 to-card to-70% bg-card ring-1 ring-border';

/**
 * Sneaker photos have opaque white backgrounds, so multiply lets the tint show through them.
 * Dark mode keeps normal blending because multiply would darken the shoe.
 */
export function wearImageClass(wear: CalendarWear): string {
  return cn(
    'bg-transparent p-0 text-[10px] leading-tight mix-blend-multiply dark:mix-blend-normal',
    wasWearJustLogged(wear) && 'wear-settle',
  );
}
