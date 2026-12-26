import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LocationDialog } from '@/components/locations/location-dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useDeleteLocation } from '@/lib/location-actions';
import { locationsQueryOptions } from '@/lib/queries';

/** The Locations section of the settings page: add, rename and delete locations. */
export function LocationSettings() {
  const { t } = useTranslation();
  const { data, error } = useQuery(locationsQueryOptions);
  const deleteLocation = useDeleteLocation();
  const locations = data?.locations;

  return (
    <section className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          {t('locations.settingsTitle')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('locations.settingsDescription')}</p>
      </div>

      {error ? <p className="text-sm text-destructive">{error.message}</p> : null}

      {locations?.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('locations.empty')}</p>
      ) : null}

      {locations && locations.length > 0 ? (
        <ul className="divide-y divide-border">
          {locations.map((location) => (
            <li key={location.id} className="flex items-center gap-2 py-2">
              <span className="min-w-0 flex-1 break-words font-medium">{location.name}</span>
              <LocationDialog location={location}>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('locations.renameLabel', { name: location.name })}
                >
                  <Pencil aria-hidden />
                </Button>
              </LocationDialog>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={deleteLocation.isPending}
                    aria-label={t('locations.deleteLabel', { name: location.name })}
                  >
                    <Trash2 aria-hidden />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t('locations.deleteTitle', { name: location.name })}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('locations.deleteDescription')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('common.cancel')}</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() =>
                        deleteLocation.mutate(location.id, {
                          onError: (mutationError) => toast.error(mutationError.message),
                        })
                      }
                    >
                      {t('locations.deleteConfirm')}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </li>
          ))}
        </ul>
      ) : null}

      <LocationDialog>
        <Button type="button" variant="outline">
          <Plus aria-hidden />
          {t('locations.addTitle')}
        </Button>
      </LocationDialog>
    </section>
  );
}
