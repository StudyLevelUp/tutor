'use client';

import { ApiError, NetworkError } from '@/api/core';
import { errorCodeKey } from '@/i18n/api-errors';
import { useTranslations } from 'next-intl';
import { useCallback } from 'react';

/** Plain-language, translated message for any error from the API client. */
export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations('errors');
  return useCallback(
    (error: unknown) => {
      if (error instanceof NetworkError) return t('network');
      if (error instanceof ApiError) {
        const key = errorCodeKey(error.code);
        if (key) return t(key);
        if (error.status === 404) return t('codes.NOT_FOUND');
        if (error.status === 429) return t('codes.RATE_LIMITED');
      }
      return t('generic');
    },
    [t],
  );
}
