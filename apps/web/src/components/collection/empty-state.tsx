import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { LogoMark } from '@/components/layout/logo-mark';
import { Button, buttonVariants } from '@/components/ui/button';

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel?: string;
  actionTo?: string;
  onClearFilters?: () => void;
};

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
      <LogoMark className="w-40 text-muted-foreground/40" />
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
    </div>
  );
}
