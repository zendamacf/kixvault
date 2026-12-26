import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { LocationDialog } from '@/components/locations/location-dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { locationsQueryOptions } from '@/lib/queries';

/** Select items cannot have an empty value, so "no location" gets a sentinel. */
const NO_LOCATION = 'none';

type LocationFieldProps = {
  value: string | null;
  onChange: (locationId: string | null) => void;
};

/** Picks where a pair is stored, with a button to add a location on the spot. */
export function LocationField({ value, onChange }: LocationFieldProps) {
  const { t } = useTranslation();
  const { data, isPending, error } = useQuery(locationsQueryOptions);
  const locations = data?.locations ?? [];

  return (
    <div className="space-y-2">
      <Label htmlFor="location">{t('locations.fieldLabel')}</Label>
      <div className="flex gap-2">
        <Select
          value={value ?? NO_LOCATION}
          onValueChange={(next) => {
            // Radix reports an empty value when the options do not hold the current one yet.
            if (next) {
              onChange(next === NO_LOCATION ? null : next);
            }
          }}
          disabled={isPending}
        >
          <SelectTrigger id="location" className="min-w-0 flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_LOCATION}>{t('locations.none')}</SelectItem>
            {locations.map((location) => (
              <SelectItem key={location.id} value={location.id}>
                {location.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <LocationDialog onSaved={(location) => onChange(location.id)}>
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-10"
            aria-label={t('locations.addTitle')}
          >
            <Plus aria-hidden />
          </Button>
        </LocationDialog>
      </div>
      {error ? <p className="text-sm text-destructive">{error.message}</p> : null}
    </div>
  );
}
