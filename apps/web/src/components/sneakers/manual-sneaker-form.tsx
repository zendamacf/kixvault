import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateSneakerInput,
  createSneakerSchema,
  type UpdateSneakerInput,
} from '@kixvault/shared';
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  type CollectionFieldValues,
  locationPayload,
  manualMarketValueFormField,
  manualMarketValuePayload,
  manualMarketValueToInput,
  replicaPayload,
  SneakerCollectionFields,
} from '@/components/sneakers/sneaker-collection-fields';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { i18n } from '@/i18n';
import { inputAmountToUsd, usdToInputAmount } from '@/lib/currency';

const manualSneakerFormSchema = createSneakerSchema.extend({
  size: z
    .number({ error: () => i18n.t('forms.sizeRequired') })
    .positive()
    .max(99),
  purchasePrice: z
    .number()
    .nonnegative()
    .optional()
    .nullable()
    .or(z.nan().transform(() => undefined)),
  manualMarketValue: manualMarketValueFormField,
});

type ManualSneakerFormValues = z.infer<typeof manualSneakerFormSchema>;

/** What the form submits: a new pair, plus the manual market value when editing. */
export type ManualSneakerFormSubmit = CreateSneakerInput &
  Pick<UpdateSneakerInput, 'manualMarketValue'>;

type ManualSneakerFormProps = {
  defaultValues?: Partial<ManualSneakerFormSubmit>;
  submitLabel: string;
  isSubmitting?: boolean;
  /** Shows the owner's own market value field; only sent when shown. */
  showManualMarketValue?: boolean;
  showReplicaFields?: boolean;
  /** Off for a retired pair, which cannot have a location. */
  showLocation?: boolean;
  onSubmit: (values: ManualSneakerFormSubmit) => Promise<void>;
};

/** Full manual entry form for brand, model, and collection fields. */
export function ManualSneakerForm({
  defaultValues,
  submitLabel,
  isSubmitting = false,
  showManualMarketValue = false,
  showReplicaFields = false,
  showLocation = true,
  onSubmit,
}: ManualSneakerFormProps) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ManualSneakerFormValues>({
    resolver: zodResolver(manualSneakerFormSchema),
    defaultValues: {
      brand: '',
      model: '',
      colorway: '',
      size: undefined,
      sizeSystem: 'mens',
      condition: 'deadstock',
      purchaseDate: '',
      notes: '',
      isReplica: false,
      ...defaultValues,
      replicaBatch: defaultValues?.replicaBatch ?? '',
      purchasePrice:
        defaultValues?.purchasePrice != null
          ? usdToInputAmount(defaultValues.purchasePrice)
          : undefined,
      manualMarketValue: manualMarketValueToInput(defaultValues?.manualMarketValue),
      nickname: defaultValues?.nickname ?? '',
    },
  });

  return (
    <form
      className="grid gap-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          brand: values.brand,
          model: values.model,
          colorway: values.colorway || null,
          nickname: values.nickname?.trim() || null,
          size: values.size,
          sizeSystem: values.sizeSystem,
          condition: values.condition,
          purchasePrice:
            values.purchasePrice != null
              ? inputAmountToUsd(values.purchasePrice, defaultValues?.purchasePrice)
              : null,
          purchaseDate: values.purchaseDate || null,
          notes: values.notes || null,
          ...locationPayload(showLocation, values.locationId),
          ...manualMarketValuePayload(
            showManualMarketValue && !values.isReplica,
            values.manualMarketValue,
            defaultValues?.manualMarketValue,
          ),
          ...replicaPayload(showReplicaFields, values.isReplica, values.replicaBatch),
          sku: null,
          primaryImage: null,
          catalogSource: null,
          catalogId: null,
          releaseDate: null,
          description: null,
        });
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="brand">{t('common.brand')}</Label>
          <Input
            id="brand"
            placeholder={t('sneakerForm.brandPlaceholder')}
            {...register('brand')}
          />
          {errors.brand ? <p className="text-sm text-destructive">{errors.brand.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="model">{t('common.model')}</Label>
          <Input
            id="model"
            placeholder={t('sneakerForm.modelPlaceholder')}
            {...register('model')}
          />
          {errors.model ? <p className="text-sm text-destructive">{errors.model.message}</p> : null}
        </div>

        <div className="space-y-2">
          <Label htmlFor="colorway">{t('common.colorway')}</Label>
          <Input
            id="colorway"
            placeholder={t('sneakerForm.colorwayPlaceholder')}
            {...register('colorway')}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="nickname">{t('sneakerForm.nickname')}</Label>
          <Input
            id="nickname"
            placeholder={t('sneakerForm.nicknamePlaceholder')}
            {...register('nickname')}
          />
        </div>
      </div>

      <SneakerCollectionFields
        register={register as unknown as UseFormRegister<CollectionFieldValues>}
        control={control as unknown as Control<CollectionFieldValues>}
        errors={errors as FieldErrors<CollectionFieldValues>}
        showManualMarketValue={showManualMarketValue}
        showReplicaFields={showReplicaFields}
        showLocation={showLocation}
      />

      <Button type="submit" size="lg" className="sm:w-fit" disabled={isSubmitting}>
        {isSubmitting ? t('common.saving') : submitLabel}
      </Button>
    </form>
  );
}
