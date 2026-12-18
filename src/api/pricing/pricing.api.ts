'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { CoursePricingDto, TutorEarningsDto } from './pricing.dto';
import type { EarningsQuery } from './pricing.types';

const coursePath = (courseId: string) => ({ params: { path: { courseId: toId(courseId) } } });

/** List prices of the tutor's courses and the tutor's income. */
export function createPricingApi(api: ApiClient) {
  return {
    /** Current price, the team's sales, and the price history. */
    async getCoursePricing(courseId: string): Promise<CoursePricingDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/pricing', coursePath(courseId)),
      );
    },

    /** Sets the list price (LKR) from now on; 0 makes the course free. */
    async setPrice(courseId: string, amount: number): Promise<CoursePricingDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/courses/{courseId}/price', {
          ...coursePath(courseId),
          body: { amount },
        }),
      );
    },

    /** This month, this year, the monthly chart and per-course income. */
    async getEarnings(query: EarningsQuery = {}): Promise<TutorEarningsDto> {
      return unwrap(await api.GET('/api/v1/tutor/earnings', { params: { query } }));
    },
  };
}

export type PricingApi = ReturnType<typeof createPricingApi>;

export function usePricingApi(): PricingApi {
  const api = useApi();
  return useMemo(() => createPricingApi(api), [api]);
}
