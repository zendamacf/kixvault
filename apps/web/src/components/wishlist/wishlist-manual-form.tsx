import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CreateWishlistItemInput,
  createWishlistItemSchema,
  sizeSystems,
  wishlistPriorities,
} from '@kixvault/shared';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { GrailSizeField } from '@/components/wishlist/grail-size-field';
import { i18n } from '@/i18n';

const formSchema = z.object({
  brand: z.string().trim().min(1).max(100),
  model: z.string().trim().min(1).max(100),
  colorway: z.string().trim().max(100).optional().nullable(),
  targetSize: z
    .number({ error: () => i18n.t('wishlist.sizeInvalid') })
    .positive({ error: () => i18n.t('wishlist.sizeInvalid') })
    .max(99, { error: () => i18n.t('wishlist.sizeInvalid') })
    .nullable()
    .optional(),
  targetSizeSystem: z.enum(sizeSystems),
  priority: z.enum(wishlistPriorities),
  notes: z.string().trim().max(2000).optional().nullable(),
});

type FormValues = z.infer<typeof formSchema>;

type WishlistManualFormProps = {
  submitLabel: string;
  isSubmitting?: boolean;
  defaultValues?: Partial<FormValues>;
  onSubmit: (values: CreateWishlistItemInput) => Promise<void>;
};

/** Manual form for adding a grail without catalog search. */
export function WishlistManualForm({
  submitLabel,
  isSubmitting = false,
  defaultValues,
  onSubmit,
}: WishlistManualFormProps) {
  const { t } = useTranslation();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      brand: '',
      model: '',
      colorway: '',
      targetSize: null,
      targetSizeSystem: 'mens',
      priority: 'medium',
      notes: '',
      ...defaultValues,
    },
  });

  const priority = watch('priority');
  const targetSizeSystem = watch('targetSizeSystem');

  return (
    <form
      className="grid gap-5"
      onSubmit={handleSubmit(async (values) => {
        const parsed = createWishlistItemSchema.parse({
          ...values,
          colorway: values.colorway || null,
          targetSize: values.targetSize ?? null,
          notes: values.notes || null,
        });
        await onSubmit(parsed);
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="brand">{t('common.brand')}</Label>
          <Input id="brand" {...register('brand')} />
          {errors.brand ? <p className="text-sm text-destructive">{errors.brand.message}</p> : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="model">{t('common.model')}</Label>
          <Input id="model" {...register('model')} />
          {errors.model ? <p className="text-sm text-destructive">{errors.model.message}</p> : null}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="colorway">{t('common.colorway')}</Label>
          <Input id="colorway" {...register('colorway')} />
        </div>
        <GrailSizeField
          id="targetSize"
          error={errors.targetSize?.message}
          sizeSystem={targetSizeSystem}
          onSizeSystemChange={(value) => setValue('targetSizeSystem', value)}
          {...register('targetSize', {
            setValueAs: (value: unknown) => (value === '' || value == null ? null : Number(value)),
          })}
        />
        <div className="grid gap-2">
          <Label htmlFor="priority">{t('common.priority')}</Label>
          <Select
            value={priority}
            onValueChange={(value) => setValue('priority', value as FormValues['priority'])}
          >
            <SelectTrigger id="priority" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">{t('wishlist.priorityOption.low')}</SelectItem>
              <SelectItem value="medium">{t('wishlist.priorityOption.medium')}</SelectItem>
              <SelectItem value="high">{t('wishlist.priorityOption.high')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-2">
        <Label htmlFor="notes">{t('common.notes')}</Label>
        <Textarea id="notes" rows={3} {...register('notes')} />
      </div>
      <Button type="submit" size="lg" className="sm:w-fit" disabled={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
