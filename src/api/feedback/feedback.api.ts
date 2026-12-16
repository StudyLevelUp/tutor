'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import type { FeedbackReceiptDto } from './feedback.dto';
import type { FeedbackFields } from './feedback.types';

export function createFeedbackApi(api: ApiClient) {
  return {
    async send(body: FeedbackFields): Promise<FeedbackReceiptDto> {
      return unwrap(await api.POST('/api/v1/tutor/feedback', { body }));
    },
  };
}

export type FeedbackApi = ReturnType<typeof createFeedbackApi>;

export function useFeedbackApi(): FeedbackApi {
  const api = useApi();
  return useMemo(() => createFeedbackApi(api), [api]);
}
