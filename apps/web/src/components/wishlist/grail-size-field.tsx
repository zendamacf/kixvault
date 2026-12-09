import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type GrailSizeFieldProps = Omit<ComponentProps<typeof Input>, 'id' | 'type'> & {
  id: string;
  error?: string;
};

/** Optional grail size, with a hint on what the size changes about market prices. */
export function GrailSizeField({ id, error, ...inputProps }: GrailSizeFieldProps) {
  const { t } = useTranslation();
  const hintId = `${id}-hint`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{t('wishlist.size')}</Label>
      <Input
        id={id}
        type="number"
        step="0.5"
        min="0.5"
        max="99"
        inputMode="decimal"
        placeholder={t('wishlist.sizePlaceholder')}
        aria-describedby={hintId}
        aria-invalid={error ? true : undefined}
        {...inputProps}
      />
      <p id={hintId} className="text-sm text-muted-foreground">
        {t('wishlist.sizeHint')}
      </p>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
