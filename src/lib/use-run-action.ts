'use client';

import { useErrorMessage } from '@/shared/lib/use-error-message';
import { toast } from '@/ui/components/toaster';
import { useCallback } from 'react';

/**
 * Runs one API action with a toast for the outcome. Resolves to the result,
 * or null when it failed (the error is already shown).
 */
export function useRunAction() {
  const errorMessage = useErrorMessage();
  return useCallback(
    async <T>(action: () => Promise<T>, success?: string): Promise<T | null> => {
      try {
        const result = await action();
        if (success) toast.success(success);
        return result;
      } catch (error) {
        toast.error(errorMessage(error));
        return null;
      }
    },
    [errorMessage],
  );
}
