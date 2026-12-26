import { zodResolver } from '@hookform/resolvers/zod';
import type { SizeSystem, VariantPrice } from '@kixvault/shared';
import { createSneakerFromCatalogSchema, type SneakerCondition } from '@kixvault/shared';
import { useEffect } from 'react';
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  CatalogSneakerSummary,
  type CatalogSneakerSummaryData,
} from '@/components/sneakers/catalog-sneaker-summary';
import { CatalogMarketPricePreview } from '@/components/sneakers/market-value';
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
import { i18n } from '@/i18n';
import { inputAmountToUsd, usdToInputAmount } from '@/lib/currency';

const collectionSneakerFormSchema = createSneakerFromCatalogSchema
  .omit({ catalogSource: true, catalogId: true })
  .extend({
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

export type CollectionSneakerFormValues = z.infer<typeof collectionSneakerFormSchema>;

type CollectionSneakerFormProps = {
  summary: CatalogSneakerSummaryData;
  variantPrices?: VariantPrice[];
  /** Pre-selects a size system from the catalog until the owner picks one. */
  suggestedSizeSystem?: SizeSystem;
  defaultValues?: Partial<CollectionSneakerFormValues>;
  submitLabel: string;
  isSubmitting?: boolean;
  /** Shows the owner's own market value field; only sent when shown. */
  showManualMarketValue?: boolean;
  showReplicaFields?: boolean;
  /** Off for a retired pair, which cannot have a location. */
  showLocation?: boolean;
  onSubmit: (values: CollectionSneakerFormValues) => Promise<void>;
};

/** Form with a read-only catalog summary and editable collection fields. */
export function CollectionSneakerForm({
  summary,
  variantPrices = [],
  suggestedSizeSystem,
  defaultValues,
  submitLabel,
  isSubmitting = false,
  showManualMarketValue = false,
  showReplicaFields = false,
  showLocation = true,
  onSubmit,
}: CollectionSneakerFormProps) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    control,
    getFieldState,
    setValue,
    formState: { errors },
  } = useForm<CollectionSneakerFormValues>({
    resolver: zodResolver(collectionSneakerFormSchema),
    defaultValues: {
      size: undefined,
      sizeSystem: 'mens',
      condition: 'deadstock' as SneakerCondition,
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
    },
  });

  // The catalog's prices load after the form appears, so the suggestion arrives late.
  useEffect(() => {
    if (suggestedSizeSystem && !getFieldState('sizeSystem').isDirty) {
      setValue('sizeSystem', suggestedSizeSystem);
    }
  }, [suggestedSizeSystem, getFieldState, setValue]);

  const size = useWatch({ control, name: 'size' });
  const sizeSystem = useWatch({ control, name: 'sizeSystem' });
  const condition = useWatch({ control, name: 'condition' });
  const purchasePrice = useWatch({ control, name: 'purchasePrice' });
  const isReplica = useWatch({ control, name: 'isReplica' });

  return (
    <form
      className="grid gap-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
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
        });
      })}
    >
      <CatalogSneakerSummary sneaker={summary} />

      <SneakerCollectionFields
        register={register as unknown as UseFormRegister<CollectionFieldValues>}
        control={control as unknown as Control<CollectionFieldValues>}
        errors={errors as FieldErrors<CollectionFieldValues>}
        showManualMarketValue={showManualMarketValue}
        showReplicaFields={showReplicaFields}
        showLocation={showLocation}
      />

      {/* A rep has no market value, so the catalog price would only mislead. */}
      {variantPrices.length > 0 && !isReplica ? (
        <CatalogMarketPricePreview
          size={size}
          sizeSystem={sizeSystem ?? 'mens'}
          condition={condition}
          variantPrices={variantPrices}
          purchasePrice={purchasePrice}
        />
      ) : null}

      <Button type="submit" size="lg" className="sm:w-fit" disabled={isSubmitting}>
        {isSubmitting ? t('common.saving') : submitLabel}
      </Button>
    </form>
  );
}
