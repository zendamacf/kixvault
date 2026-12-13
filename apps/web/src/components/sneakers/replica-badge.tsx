import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

/** Marks a pair as a rep. Neutral colors, because the accent is not for small text. */
export function ReplicaBadge({ className }: { className?: string }) {
  const { t } = useTranslation();

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border',
        className,
      )}
    >
      {t('replica.badge')}
    </span>
  );
}
