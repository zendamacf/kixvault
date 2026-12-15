import { createContext, type ReactNode, useState } from 'react';
import { cn } from '@/lib/utils';

/** The spot in a card's header, top right, where a chart puts its Chart/Table toggle. */
export const ChartCardActionsContext = createContext<HTMLElement | null>(null);

type ChartCardProps = {
  title: ReactNode;
  description?: string;
  /** Shown instead of the content when `isEmpty` is true. */
  emptyMessage?: string;
  isEmpty?: boolean;
  children: ReactNode;
  footnote?: string;
  className?: string;
};

/** Titled card shared by the analytics charts and the monthly summary, with an empty state. */
export function ChartCard({
  title,
  description,
  emptyMessage,
  isEmpty = false,
  children,
  footnote,
  className,
}: ChartCardProps) {
  const [actionsSlot, setActionsSlot] = useState<HTMLElement | null>(null);

  return (
    <section
      className={cn(
        'min-w-0 space-y-3 rounded-2xl bg-card p-4 ring-1 ring-border sm:p-5',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-0.5">
          <h2 className="font-heading text-lg font-semibold tracking-tight">{title}</h2>
          {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
        </div>
        <div ref={setActionsSlot} className="shrink-0" />
      </div>
      {isEmpty ? (
        <p className="py-8 text-center text-sm text-muted-foreground">{emptyMessage}</p>
      ) : (
        <ChartCardActionsContext value={actionsSlot}>{children}</ChartCardActionsContext>
      )}
      {footnote && !isEmpty ? <p className="text-xs text-muted-foreground">{footnote}</p> : null}
    </section>
  );
}
