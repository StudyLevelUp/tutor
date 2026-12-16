'use client';

import { useQuery } from '@tanstack/react-query';
import { usePublishingApi } from './publishing.api';
import { publishingKeys } from './publishing.keys';

/** The readiness checklist; always re-read (it follows every edit). */
export function useReadiness(courseId: string) {
  const publishing = usePublishingApi();
  return useQuery({
    queryKey: publishingKeys.readiness(courseId),
    queryFn: () => publishing.getReadiness(courseId),
    staleTime: 0,
  });
}

export function useSubmissions(courseId: string) {
  const publishing = usePublishingApi();
  return useQuery({
    queryKey: publishingKeys.submissions(courseId),
    queryFn: () => publishing.listSubmissions(courseId),
    staleTime: 0,
  });
}
