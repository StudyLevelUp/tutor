'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { TutorReviewDto } from './reviews.dto';
import type { ReviewPage, ReviewQuery } from './reviews.types';

const reviewPath = (reviewId: string) => ({ params: { path: { reviewId: toId(reviewId) } } });

/** Reviews of the tutor's courses and the public replies to them. */
export function createReviewsApi(api: ApiClient) {
  return {
    /** Reviews with replies, newest first. */
    async list(courseId: string, query: ReviewQuery = {}): Promise<ReviewPage> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/reviews', {
          params: { path: { courseId: toId(courseId) }, query },
        }),
      );
    },

    /** Adds or replaces the reply to a review. */
    async saveReply(reviewId: string, body: string): Promise<TutorReviewDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/reviews/{reviewId}/reply', {
          ...reviewPath(reviewId),
          body: { body },
        }),
      );
    },

    async removeReply(reviewId: string): Promise<TutorReviewDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/reviews/{reviewId}/reply', reviewPath(reviewId)),
      );
    },
  };
}

export type ReviewsApi = ReturnType<typeof createReviewsApi>;

export function useReviewsApi(): ReviewsApi {
  const api = useApi();
  return useMemo(() => createReviewsApi(api), [api]);
}
