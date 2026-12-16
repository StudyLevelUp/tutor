'use client';

import { useQuery } from '@tanstack/react-query';
import { useQualificationsApi } from './qualifications.api';
import { qualificationKeys } from './qualifications.keys';

export function useQualifications() {
  const qualifications = useQualificationsApi();
  return useQuery({
    queryKey: qualificationKeys.qualifications,
    queryFn: () => qualifications.list(),
  });
}
