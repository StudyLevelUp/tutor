'use client';

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { courseKeys } from '../courses/courses.keys';
import { usePricingApi } from './pricing.api';
import type { CoursePricingDto } from './pricing.dto';
import { pricingKeys } from './pricing.keys';

export function useCoursePricing(courseId: string) {
  const pricing = usePricingApi();
  return useQuery({
    queryKey: pricingKeys.coursePricing(courseId),
    queryFn: () => pricing.getCoursePricing(courseId),
  });
}

/** Income summary; `year` null = this year. The previous year stays on screen while the next loads. */
export function useEarnings(year: number | null) {
  const pricing = usePricingApi();
  return useQuery({
    queryKey: pricingKeys.earningsForYear(year),
    queryFn: () => pricing.getEarnings(year === null ? {} : { year }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

/** After a price change: store the pricing and refresh lists that show the price. */
export function useStorePricing() {
  const queryClient = useQueryClient();
  return useCallback(
    (pricing: CoursePricingDto) => {
      queryClient.setQueryData(pricingKeys.coursePricing(pricing.courseId), pricing);
      void queryClient.invalidateQueries({ queryKey: courseKeys.courses });
      void queryClient.invalidateQueries({ queryKey: courseKeys.course(pricing.courseId) });
      void queryClient.invalidateQueries({ queryKey: pricingKeys.earnings });
    },
    [queryClient],
  );
}
