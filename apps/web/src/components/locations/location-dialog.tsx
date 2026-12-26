import { LOCATION_NAME_MAX_LENGTH } from '@kixvault/shared';
import { type FormEvent, type ReactNode, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSaveLocation } from '@/lib/location-actions';
import type { Location } from '@/lib/queries';

type LocationDialogProps = {
  /** The location to rename. Omitted to add a new one. */
  location?: Location;
  onSaved?: (location: Location) => void;
  /** The button that opens the dialog. */
  children: ReactNode;
};

/** Adds a location, or renames one. */
export function LocationDialog({ location, onSaved, children }: LocationDialogProps) {
  const { t } = useTranslation();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const save = useSaveLocation({
    onSaved: (saved) => {
      setOpen(false);
      onSaved?.(saved);
    },
  });
  const trimmedName = name.trim();

  function handleOpenChange(next: boolean) {
    if (next) {
      setName(location?.name ?? '');
      save.reset();
    }

    setOpen(next);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // React events bubble through portals, so this would also submit the pair form.
    event.stopPropagation();

    if (trimmedName && !save.isPending) {
      save.mutate({ id: location?.id, name: trimmedName });
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {location ? t('locations.renameTitle') : t('locations.addTitle')}
          </DialogTitle>
          <DialogDescription>
            {location
              ? t('locations.renameDescription', { name: location.name })
              : t('locations.addDescription')}
          </DialogDescription>
        </DialogHeader>
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor={inputId}>{t('locations.nameLabel')}</Label>
            <Input
              id={inputId}
              value={name}
              maxLength={LOCATION_NAME_MAX_LENGTH}
              placeholder={t('locations.namePlaceholder')}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
            />
            {save.error ? (
              <p className="text-sm text-destructive" role="alert">
                {save.error.message}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={!trimmedName || save.isPending}>
              {save.isPending
                ? t('common.saving')
                : location
                  ? t('locations.renameSubmit')
                  : t('locations.addSubmit')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
