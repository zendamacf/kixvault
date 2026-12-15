import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type StatTileProps = {
  label: string;
  value: string;
  /** The headline number of a row of tiles, set larger. */
  hero?: boolean;
  /** Classes for the value only, such as `text-gain`. */
  valueClassName?: string;
  className?: string;
  /** Context under the value, such as a change or a comparison. */
  children?: ReactNode;
};

/** A labeled number on its own plinth, shared by the analytics and monthly summary pages. */
export function StatTile({
  label,
  value,
  hero = false,
  valueClassName,
  className,
  children,
}: StatTileProps) {
  return (
    <div className={cn('min-w-0 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5', className)}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={cn(
          'mt-1 font-heading font-semibold tracking-tight tabular-nums',
          hero ? 'text-5xl' : 'text-3xl',
          valueClassName,
        )}
      >
        {value}
      </p>
      {children ? (
        <div className="mt-1 space-y-0.5 text-sm text-muted-foreground">{children}</div>
      ) : null}
    </div>
  );
}
