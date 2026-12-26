import { type LocationFilter as LocationFilterValue, NO_LOCATION_FILTER } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Location } from '@/lib/queries';

const ALL_LOCATIONS = 'all';

type LocationFilterProps = {
  locations: Location[];
  /** A location id, `none` for pairs without a location, or undefined for all pairs. */
  value: LocationFilterValue | undefined;
  onChange: (value: LocationFilterValue | undefined) => void;
};

export function LocationFilter({ locations, value, onChange }: LocationFilterProps) {
  const { t } = useTranslation();

  return (
    <div className="min-w-32 flex-1 sm:w-44 sm:flex-none">
      <Label htmlFor="location-filter" className="sr-only">
        {t('locations.fieldLabel')}
      </Label>
      <Select
        value={value ?? ALL_LOCATIONS}
        onValueChange={(next) => onChange(next === ALL_LOCATIONS ? undefined : next)}
      >
        <SelectTrigger id="location-filter" className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL_LOCATIONS}>{t('locations.all')}</SelectItem>
          {locations.map((location) => (
            <SelectItem key={location.id} value={location.id}>
              {location.name}
            </SelectItem>
          ))}
          <SelectItem value={NO_LOCATION_FILTER}>{t('locations.none')}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
