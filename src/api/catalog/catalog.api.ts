'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import type { SubjectDto, SyllabusUnitDto } from './catalog.dto';
import type { PublicCoursePage, PublicCourseQuery } from './catalog.types';

/** Public, unauthenticated catalogue endpoints (/api/v1/public/*). */
export function createCatalogApi(api: ApiClient) {
  return {
    async listSubjects(): Promise<SubjectDto[]> {
      return unwrap(await api.GET('/api/v1/public/subjects'));
    },

    /** Units and labels of a subject's syllabus (topic tags, T-STR-05). */
    async getSyllabus(subjectId: number): Promise<SyllabusUnitDto[]> {
      return unwrap(
        await api.GET('/api/v1/public/subjects/{subjectId}/syllabus', {
          params: { path: { subjectId } },
        }),
      );
    },

    async searchCourses(query: PublicCourseQuery = {}): Promise<PublicCoursePage> {
      return unwrap(await api.GET('/api/v1/public/courses', { params: { query } }));
    },
  };
}

export type CatalogApi = ReturnType<typeof createCatalogApi>;

export function useCatalogApi(): CatalogApi {
  const api = useApi();
  return useMemo(() => createCatalogApi(api), [api]);
}
