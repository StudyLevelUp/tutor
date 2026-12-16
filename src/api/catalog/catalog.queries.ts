'use client';

import { useQuery } from '@tanstack/react-query';
import { useCatalogApi } from './catalog.api';
import { catalogKeys } from './catalog.keys';

/** Subjects for course and profile forms; they rarely change. */
export function useSubjects() {
  const catalog = useCatalogApi();
  return useQuery({
    queryKey: catalogKeys.subjects,
    queryFn: () => catalog.listSubjects(),
    staleTime: Infinity,
  });
}

/** The syllabus of the course's subject, for topic tags (T-STR-05). It rarely changes. */
export function useSyllabus(subjectId: number) {
  const catalog = useCatalogApi();
  return useQuery({
    queryKey: catalogKeys.syllabus(subjectId),
    queryFn: () => catalog.getSyllabus(subjectId),
    staleTime: Infinity,
  });
}
