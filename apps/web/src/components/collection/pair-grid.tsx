import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Column layout shared by the collection and grail grids and their loading skeletons. */
export const PAIR_GRID_CLASS = 'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4';

/** A grid of pair tiles. Each child should be an `<li>`. */
export function PairGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn(PAIR_GRID_CLASS, 'pair-grid', className)}>{children}</ul>;
}
