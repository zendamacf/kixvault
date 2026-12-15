import type { MoveWishlistToCollectionInput, UpdateWishlistItemInput } from '@kixvault/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/layout/back-link';
import { PriceHistory } from '@/components/sneakers/price-history';
import { SneakerName } from '@/components/sneakers/sneaker-name';
import { SneakerThumbnail } from '@/components/sneakers/sneaker-thumbnail';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { MoveToCollectionForm } from '@/components/wishlist/move-to-collection-form';
import { PriceRangeHistory } from '@/components/wishlist/price-range-history';
import { WishlistManualForm } from '@/components/wishlist/wishlist-manual-form';
import { api, parseApiError } from '@/lib/api';
import { celebrate } from '@/lib/celebrate';
import { wishlistItemQueryOptions, wishlistPriceHistoryQueryOptions } from '@/lib/queries';
import { formatSize } from '@/lib/sizes';
import { showGrailClearedToast } from '@/lib/wishlist';

export const Route = createFileRoute('/_authenticated/grails/$itemId/edit')({
  component: EditGrailPage,
});

function EditGrailPage() {
  const { t } = useTranslation();
  const { itemId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery(wishlistItemQueryOptions(itemId));
  const item = data?.item;
  // A grail with a size has that size's history; one without has the range across sizes.
  // Either needs a catalog link.
  const hasPriceHistory = Boolean(item?.catalogSource && item.sku);
  const { data: priceHistoryData, isLoading: priceHistoryLoading } = useQuery({
    ...wishlistPriceHistoryQueryOptions(itemId),
    enabled: hasPriceHistory,
  });

  const updateMutation = useMutation({
    mutationFn: async (values: UpdateWishlistItemInput) => {
      const response = await api.api.wishlist[':id'].$patch({
        param: { id: itemId },
        json: values,
      });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('errors.updateGrail')));
      }

      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await api.api.wishlist[':id'].$delete({
        param: { id: itemId },
      });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('errors.removeGrail')));
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      await navigate({ to: '/grails' });
    },
  });

  const moveMutation = useMutation({
    mutationFn: async (values: MoveWishlistToCollectionInput) => {
      const response = await api.api.wishlist[':id']['move-to-collection'].$post({
        param: { id: itemId },
        json: values,
      });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('errors.moveToCollection')));
      }

      return response.json();
    },
    onSuccess: async (data) => {
      if (!('sneaker' in data)) {
        return;
      }

      celebrate('big');

      if (item) {
        showGrailClearedToast([{ brand: item.brand, model: item.model }]);
      }

      await queryClient.invalidateQueries({ queryKey: ['wishlist'] });
      await queryClient.invalidateQueries({ queryKey: ['sneakers'] });
      await queryClient.invalidateQueries({ queryKey: ['stats'] });
      await navigate({ to: '/sneakers/$sneakerId', params: { sneakerId: data.sneaker.id } });
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <BackLink to="/grails">{t('common.backToGrails')}</BackLink>
        <p className="text-sm text-destructive" role="alert">
          {t('grails.edit.notFound')}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div className="space-y-5">
        <BackLink to="/grails">{t('common.backToGrails')}</BackLink>
        <div className="flex items-center gap-5">
          <div className="w-28 shrink-0 rounded-2xl bg-card ring-1 ring-border">
            <SneakerThumbnail
              imageUrl={item.imageUrl}
              alt={`${item.brand} ${item.model}`}
              className="aspect-[5/4] w-full rounded-none p-2"
            />
          </div>
          <h1 className="font-heading text-3xl leading-[1.1] tracking-tight sm:text-4xl">
            <span className="font-semibold">
              <SneakerName brand={item.brand} model={item.model} />
            </span>
          </h1>
        </div>
      </div>

      <WishlistManualForm
        submitLabel={updateMutation.isPending ? t('common.saving') : t('common.saveChanges')}
        isSubmitting={updateMutation.isPending}
        defaultValues={{
          brand: item.brand,
          model: item.model,
          colorway: item.colorway,
          targetSize: item.targetSize,
          targetSizeSystem: item.targetSizeSystem,
          priority: item.priority,
          notes: item.notes,
        }}
        onSubmit={async (values) => {
          await updateMutation.mutateAsync(values);
        }}
      />

      {hasPriceHistory ? (
        <section className="space-y-3">
          <div className="space-y-1">
            <h2 className="font-heading text-2xl font-semibold tracking-tight">
              {t('grails.edit.priceHistory')}
            </h2>
            <p className="text-sm text-muted-foreground">
              {item.targetSize != null
                ? t('grails.edit.priceHistoryDescription', {
                    size: formatSize(item.targetSize, item.targetSizeSystem),
                  })
                : t('grails.edit.priceRangeHistoryDescription')}
            </p>
          </div>
          {priceHistoryLoading ? (
            <Skeleton className="h-24 w-full rounded-2xl" />
          ) : item.targetSize != null ? (
            <PriceHistory history={priceHistoryData?.history ?? []} />
          ) : (
            <PriceRangeHistory history={priceHistoryData?.rangeHistory ?? []} />
          )}
        </section>
      ) : null}

      {/* Remount when the saved size changes so the move form picks it up as its default. */}
      <MoveToCollectionForm
        key={`${item.targetSize ?? 'no-size'}-${item.targetSizeSystem}`}
        defaultSize={item.targetSize}
        defaultSizeSystem={item.targetSizeSystem}
        isSubmitting={moveMutation.isPending}
        onSubmit={async (values) => {
          await moveMutation.mutateAsync(values);
        }}
      />

      <div>
        <Button
          type="button"
          variant="destructive"
          onClick={() => deleteMutation.mutate()}
          disabled={deleteMutation.isPending}
        >
          <Trash2 aria-hidden />
          {t('grails.edit.remove')}
        </Button>
      </div>
    </div>
  );
}
