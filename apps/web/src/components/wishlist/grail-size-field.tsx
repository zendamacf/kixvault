import type { SizeSystem } from '@kixvault/shared';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { SizeSystemSelect } from '@/components/sneakers/size-system-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

type GrailSizeFieldProps = Omit<ComponentProps<typeof Input>, 'id' | 'type'> & {
  id: string;
  error?: string;
  sizeSystem: SizeSystem;
  onSizeSystemChange: (value: SizeSystem) => void;
};

/** Optional grail size and its size system, with a hint on what the size changes about prices. */
export function GrailSizeField({
  id,
  error,
  sizeSystem,
  onSizeSystemChange,
  className,
  ...inputProps
}: GrailSizeFieldProps) {
  const { t } = useTranslation();
  const hintId = `${id}-hint`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{t('wishlist.size')}</Label>
      <div className={cn('flex gap-2', className)}>
        <Input
          id={id}
          type="number"
          step="0.5"
          min="0.5"
          max="99"
          inputMode="decimal"
          className="min-w-0 flex-1"
          placeholder={t('wishlist.sizePlaceholder')}
          aria-describedby={hintId}
          aria-invalid={error ? true : undefined}
          {...inputProps}
        />
        <SizeSystemSelect
          id={`${id}-system`}
          value={sizeSystem}
          onValueChange={onSizeSystemChange}
        />
      </div>
      <p id={hintId} className="text-sm text-muted-foreground">
        {t('wishlist.sizeHint')}
      </p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
