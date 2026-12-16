'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { ReportPage, ReportQuery } from './reports.types';

/** Content reports from students (read only for tutors). */
export function createReportsApi(api: ApiClient) {
  return {
    async list(courseId: string, query: ReportQuery = {}): Promise<ReportPage> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/reports', {
          params: { path: { courseId: toId(courseId) }, query },
        }),
      );
    },
  };
}

export type ReportsApi = ReturnType<typeof createReportsApi>;

export function useReportsApi(): ReportsApi {
  const api = useApi();
  return useMemo(() => createReportsApi(api), [api]);
}
