import { zodResolver } from '@hookform/resolvers/zod';
import {
  type MoveWishlistToCollectionInput,
  moveWishlistToCollectionSchema,
  type SizeSystem,
} from '@kixvault/shared';
import type { Control, FieldErrors, UseFormRegister } from 'react-hook-form';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import {
  type CollectionFieldValues,
  SneakerCollectionFields,
} from '@/components/sneakers/sneaker-collection-fields';
import { Button } from '@/components/ui/button';
import { i18n } from '@/i18n';
import { inputAmountToUsd } from '@/lib/currency';

const formSchema = moveWishlistToCollectionSchema.omit({ size: true }).extend({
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
});

type FormValues = z.infer<typeof formSchema>;

type MoveToCollectionFormProps = {
  /** The grail's size, used as the starting size of the new pair. */
  defaultSize?: number | null;
  /** The grail's size system, used as the starting size system of the new pair. */
  defaultSizeSystem?: SizeSystem;
  isSubmitting?: boolean;
  onSubmit: (values: MoveWishlistToCollectionInput) => Promise<void>;
};

/** Converts a grail into an owned pair in the vault. */
export function MoveToCollectionForm({
  defaultSize,
  defaultSizeSystem = 'mens',
  isSubmitting = false,
  onSubmit,
}: MoveToCollectionFormProps) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      ...(defaultSize != null ? { size: defaultSize } : {}),
      sizeSystem: defaultSizeSystem,
      condition: 'deadstock',
      purchaseDate: '',
      notes: '',
    },
  });

  return (
    <form
      className="grid gap-5 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit({
          size: values.size,
          sizeSystem: values.sizeSystem,
          condition: values.condition,
          purchasePrice:
            values.purchasePrice != null ? inputAmountToUsd(values.purchasePrice) : null,
          purchaseDate: values.purchaseDate || null,
          notes: values.notes || null,
          locationId: values.locationId ?? null,
        });
      })}
    >
      <div>
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          {t('wishlist.moveTitle')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('wishlist.moveDescription')}</p>
      </div>
      <SneakerCollectionFields
        register={register as unknown as UseFormRegister<CollectionFieldValues>}
        control={control as unknown as Control<CollectionFieldValues>}
        errors={errors as FieldErrors<CollectionFieldValues>}
      />
      <Button type="submit" size="lg" className="sm:w-fit" disabled={isSubmitting}>
        {t('wishlist.moveTitle')}
      </Button>
    </form>
  );
}
