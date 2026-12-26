import { type SizeSystem, sneakerConditions } from '@kixvault/shared';
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { Controller, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { LocationField } from '@/components/locations/location-field';
import { SizeSystemSelect } from '@/components/sneakers/size-system-select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  currencyInputStep,
  getActiveCurrency,
  inputAmountToUsd,
  usdToInputAmount,
} from '@/lib/currency';
import { formatCondition } from '@/lib/utils';

/** Form schema for the owner's own market value: an empty or invalid input clears it. */
export const manualMarketValueFormField = z
  .number()
  .positive()
  .optional()
  .nullable()
  .or(z.nan().transform(() => null));

/** The stored USD value as the field shows it, in the active currency. */
export function manualMarketValueToInput(usd: number | null | undefined): number | null {
  return usd != null ? usdToInputAmount(usd) : null;
}

/**
 * The manual market value to send: nothing when the field is hidden, else USD, or null to clear
 * it. An unchanged value converts back to the original so it does not drift.
 */
export function manualMarketValuePayload(
  shown: boolean,
  value: number | null | undefined,
  originalUsd: number | null | undefined,
): { manualMarketValue?: number | null } {
  if (!shown) {
    return {};
  }

  return { manualMarketValue: value != null ? inputAmountToUsd(value, originalUsd) : null };
}

/**
 * Nothing is sent while the fields are hidden, so saving a pair with rep tracking off never
 * touches its rep flag. The API trims the batch and drops it for a pair that is not a rep.
 */
export function replicaPayload(
  shown: boolean,
  isReplica: boolean | undefined,
  replicaBatch: string | null | undefined,
): { isReplica?: boolean; replicaBatch?: string | null } {
  return shown ? { isReplica: Boolean(isReplica), replicaBatch } : {};
}

/** Nothing is sent while the field is hidden, because the API refuses it for a retired pair. */
export function locationPayload(
  shown: boolean,
  locationId: string | null | undefined,
): { locationId?: string | null } {
  return shown ? { locationId: locationId ?? null } : {};
}

/** The values `SneakerCollectionFields` registers; each form casts its own form to these. */
export type CollectionFieldValues = {
  size: number;
  sizeSystem?: SizeSystem;
  condition: (typeof sneakerConditions)[number];
  purchasePrice?: number | null;
  purchaseDate?: string | null;
  notes?: string | null;
  locationId?: string | null;
  manualMarketValue?: number | null;
  isReplica?: boolean;
  replicaBatch?: string | null;
};

type SneakerCollectionFieldsProps = {
  register: UseFormRegister<CollectionFieldValues>;
  control: Control<CollectionFieldValues>;
  errors: FieldErrors<CollectionFieldValues>;
  /** Shows the owner's own market value, a fallback for pairs StockX has no price for. */
  showManualMarketValue?: boolean;
  showReplicaFields?: boolean;
  /** Off for a retired pair, which cannot have a location. */
  showLocation?: boolean;
};

/** Shared form fields for size and size system, condition, purchase price/date, location, and notes. */
export function SneakerCollectionFields({
  register,
  control,
  errors,
  showManualMarketValue = false,
  showReplicaFields = false,
  showLocation = true,
}: SneakerCollectionFieldsProps) {
  const { t } = useTranslation();
  const isReplica = useWatch({ control, name: 'isReplica' }) ?? false;
  // A rep has no market value, so the field would only collect a value the API refuses.
  const showMarketValue = showManualMarketValue && !isReplica;

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="size">{t('sneakerForm.size')}</Label>
          <div className="flex gap-2">
            <Input
              id="size"
              type="number"
              step="0.5"
              className="min-w-0 flex-1"
              placeholder={t('sneakerForm.sizePlaceholder')}
              {...register('size', { valueAsNumber: true })}
            />
            <Controller
              name="sizeSystem"
              control={control}
              render={({ field }) => (
                <SizeSystemSelect
                  id="sizeSystem"
                  value={field.value ?? 'mens'}
                  onValueChange={field.onChange}
                />
              )}
            />
          </div>
          {errors.size ? <p className="text-sm text-destructive">{errors.size.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="condition">{t('sneakerForm.condition')}</Label>
          <Controller
            name="condition"
            control={control}
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="condition" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {sneakerConditions.map((condition) => (
                    <SelectItem key={condition} value={condition}>
                      {formatCondition(condition)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="purchasePrice">
            {t('sneakerForm.purchasePriceIn', { currency: getActiveCurrency().code })}
          </Label>
          <Input
            id="purchasePrice"
            type="number"
            step={currencyInputStep()}
            placeholder={t('sneakerForm.purchasePricePlaceholder')}
            {...register('purchasePrice', {
              setValueAs: (value) => (value === '' ? undefined : Number(value)),
            })}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="purchaseDate">{t('sneakerForm.purchaseDate')}</Label>
          <Input id="purchaseDate" type="date" {...register('purchaseDate')} />
          {errors.purchaseDate ? (
            <p className="text-sm text-destructive">{errors.purchaseDate.message}</p>
          ) : null}
        </div>

        {showLocation ? (
          <Controller
            name="locationId"
            control={control}
            render={({ field }) => (
              <LocationField value={field.value ?? null} onChange={field.onChange} />
            )}
          />
        ) : null}

        {showMarketValue ? (
          <div className="space-y-2">
            <Label htmlFor="manualMarketValue">
              {t('sneakerForm.manualMarketValueIn', { currency: getActiveCurrency().code })}
            </Label>
            <Input
              id="manualMarketValue"
              type="number"
              step={currencyInputStep()}
              placeholder={t('sneakerForm.manualMarketValuePlaceholder')}
              aria-describedby="manualMarketValueHint"
              {...register('manualMarketValue', {
                // Also runs on the `null` default when the field mounts; Number(null) would be 0.
                setValueAs: (value) => (value === '' || value == null ? null : Number(value)),
              })}
            />
            <p id="manualMarketValueHint" className="text-sm text-muted-foreground">
              {t('sneakerForm.manualMarketValueHint')}
            </p>
            {errors.manualMarketValue ? (
              <p className="text-sm text-destructive">{errors.manualMarketValue.message}</p>
            ) : null}
          </div>
        ) : null}
      </div>

      {showReplicaFields ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex items-start justify-between gap-4 sm:col-span-2">
            <div className="space-y-1">
              <Label htmlFor="isReplica">{t('sneakerForm.isReplica')}</Label>
              <p id="isReplicaHint" className="text-sm text-muted-foreground">
                {t('sneakerForm.isReplicaHint')}
              </p>
            </div>
            <Controller
              name="isReplica"
              control={control}
              render={({ field }) => (
                <Switch
                  id="isReplica"
                  aria-describedby="isReplicaHint"
                  checked={field.value ?? false}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </div>

          {isReplica ? (
            <div className="space-y-2">
              <Label htmlFor="replicaBatch">{t('sneakerForm.replicaBatch')}</Label>
              <Input
                id="replicaBatch"
                maxLength={50}
                placeholder={t('sneakerForm.replicaBatchPlaceholder')}
                {...register('replicaBatch')}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="notes">{t('common.notes')}</Label>
        <Textarea
          id="notes"
          placeholder={t('sneakerForm.notesPlaceholder')}
          {...register('notes')}
        />
      </div>
    </>
  );
}
