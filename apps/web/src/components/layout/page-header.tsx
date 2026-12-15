import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** The large muted sentence that opens a list page. Wrap figures in bold `text-foreground`. */
export function PageSummary({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={cn(
        'max-w-4xl text-balance font-heading text-3xl leading-[1.15] tracking-tight text-muted-foreground sm:text-4xl',
        className,
      )}
    >
      {children}
    </p>
  );
}

type PageHeaderProps = {
  /** The summary sentence and any notes under it. */
  children: ReactNode;
  /** The page's primary action, kept top-right on every list page. */
  actions?: ReactNode;
};

/** Opening block of a list page: a summary on the left and its actions on the right. */
export function PageHeader({ children, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div className="min-w-0 flex-1 basis-80 space-y-2">{children}</div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
