import { type SizeSystem, sizeSystems } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatSizeSystem } from '@/lib/sizes';

type SizeSystemSelectProps = {
  id: string;
  value: SizeSystem;
  onValueChange: (value: SizeSystem) => void;
};

/** Men's, women's or youth, shown next to a size input. */
export function SizeSystemSelect({ id, value, onValueChange }: SizeSystemSelectProps) {
  const { t } = useTranslation();

  return (
    <Select value={value} onValueChange={(next) => onValueChange(next as SizeSystem)}>
      <SelectTrigger id={id} aria-label={t('sizeSystem.label')} className="w-32">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {sizeSystems.map((system) => (
          <SelectItem key={system} value={system}>
            {formatSizeSystem(system)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
