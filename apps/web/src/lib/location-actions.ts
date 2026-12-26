import { useMutation, useQueryClient } from '@tanstack/react-query';
import { i18n } from '@/i18n';
import { api, parseApiError } from '@/lib/api';
import { type Location, locationsQueryOptions } from '@/lib/queries';

/** Pairs and analytics carry the name of a location, so they go stale with it. */
function useInvalidateLocations() {
  const queryClient = useQueryClient();

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: locationsQueryOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: ['sneakers'] }),
      queryClient.invalidateQueries({ queryKey: ['stats'] }),
    ]);
}

/** Creates a location, or renames one when `id` is given. */
export function useSaveLocation(options: { onSaved?: (location: Location) => void } = {}) {
  const invalidate = useInvalidateLocations();

  return useMutation({
    mutationFn: async ({ id, name }: { id?: string; name: string }): Promise<Location> => {
      const response = id
        ? await api.api.locations[':id'].$patch({ param: { id }, json: { name } })
        : await api.api.locations.$post({ json: { name } });

      if (!response.ok) {
        throw new Error(await parseApiError(response, i18n.t('errors.saveLocation')));
      }

      return ((await response.json()) as { location: Location }).location;
    },
    onSuccess: async (location) => {
      // The list must hold the new location before a select can show it.
      await invalidate();
      options.onSaved?.(location);
    },
  });
}

export function useDeleteLocation() {
  const invalidate = useInvalidateLocations();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.api.locations[':id'].$delete({ param: { id } });

      if (!response.ok) {
        throw new Error(await parseApiError(response, i18n.t('errors.deleteLocation')));
      }
    },
    onSuccess: invalidate,
  });
}
