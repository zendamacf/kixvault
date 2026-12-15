import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LogoMark } from '@/components/layout/logo-mark';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onClearFilters?: () => void;
  /** A short "how it works" list shown under the call to action on a first-run state. */
  steps?: string[];
};

/** Three plinths as a ghost of the grid to come, the middle one lit in the accent. */
function GhostShelf() {
  const plinth =
    'rise-in grid aspect-[5/4] w-24 place-items-center rounded-2xl ring-1 ring-border sm:w-36';

  return (
    <div aria-hidden className="flex items-end justify-center gap-3 pt-2 pb-3">
      <div
        className={cn(plinth, 'translate-y-2 -rotate-6 bg-background')}
        style={{ '--rise-delay': '0ms' } as React.CSSProperties}
      >
        <LogoMark className="w-3/4 text-muted-foreground/25" />
      </div>
      <div
        className={cn(
          plinth,
          'w-28 bg-card shadow-primary/25 shadow-xl ring-2 ring-primary/50 sm:w-44',
        )}
        style={{ '--rise-delay': '90ms' } as React.CSSProperties}
      >
        <LogoMark className="w-3/4 text-primary" />
      </div>
      <div
        className={cn(plinth, 'translate-y-2 rotate-6 bg-background')}
        style={{ '--rise-delay': '180ms' } as React.CSSProperties}
      >
        <LogoMark className="w-3/4 text-muted-foreground/25" />
      </div>
    </div>
  );
}

/**
 * Message and action when a list is empty. With a link it is a first-run state with the logo.
 * With only a reset button it is a compact "filters hid everything" state.
 */
export function EmptyState({
  title,
  description,
  actionLabel,
  actionTo,
  onClearFilters,
  steps,
}: EmptyStateProps) {
  const { t } = useTranslation();
  const compact = !actionTo;

  if (compact) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl bg-card px-6 py-10 text-center ring-1 ring-border">
        <div className="space-y-1">
          <h2 className="font-heading text-lg font-semibold tracking-tight">{title}</h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
        {onClearFilters ? (
          <Button type="button" variant="outline" onClick={onClearFilters}>
            {t('collection.resetFilters')}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-6 rounded-3xl bg-card px-6 py-14 text-center ring-1 ring-border">
      <GhostShelf />
      <div className="space-y-2">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="mx-auto max-w-md text-muted-foreground">{description}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {actionLabel ? (
          <Link to={actionTo} className={buttonVariants({ size: 'lg' })}>
            {actionLabel}
          </Link>
        ) : null}
        {onClearFilters ? (
          <Button type="button" size="lg" variant="outline" onClick={onClearFilters}>
            {t('collection.resetFilters')}
          </Button>
        ) : null}
      </div>
      {steps && steps.length > 0 ? (
        <ol className="grid w-full max-w-2xl gap-3 pt-2 text-left sm:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step} className="flex items-start gap-3 text-sm text-muted-foreground">
              <span
                aria-hidden
                className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted font-heading text-xs font-semibold text-foreground"
              >
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  );
}
