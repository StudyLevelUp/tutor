'use client';

import { useErrorMessage } from '@/shared/lib/use-error-message';
import { toast } from '@/ui/components/toaster';
import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';

/**
 * Optimistic reorder (§8.2): the list moves at once, the API gets every id in
 * the new order, and a failure puts the old order back with a message.
 */
export function useReorder<T extends { id: string }>(
  queryKey: QueryKey,
  save: (orderedIds: string[]) => Promise<T[]>,
) {
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  return useMutation({
    mutationFn: save,
    onMutate: async (orderedIds) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<T[]>(queryKey);
      if (previous) {
        const byId = new Map(previous.map((item) => [item.id, item]));
        queryClient.setQueryData<T[]>(
          queryKey,
          orderedIds.map((id) => byId.get(id)).filter((item): item is T => item !== undefined),
        );
      }
      return { previous };
    },
    onError: (error, _ids, context) => {
      if (context?.previous) queryClient.setQueryData(queryKey, context.previous);
      toast.error(errorMessage(error));
    },
    onSuccess: (items) => {
      queryClient.setQueryData(queryKey, items);
    },
  });
}
