'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  CourseInsightsDto,
  CourseInsightsSummaryDto,
  HardQuestionDto,
  LessonInsightsListDto,
} from './insights.dto';
import type { HardestQuestionsQuery } from './insights.types';

const coursePath = (courseId: string) => ({ path: { courseId: toId(courseId) } });

/** Course statistics (T-INS-01..04). */
export function createInsightsApi(api: ApiClient) {
  return {
    /** One summary per course: enrolments, completion, rating. */
    async listCourseSummaries(): Promise<CourseInsightsSummaryDto[]> {
      return unwrap(await api.GET('/api/v1/tutor/insights/courses'));
    },

    async getCourse(courseId: string): Promise<CourseInsightsDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/insights', {
          params: coursePath(courseId),
        }),
      );
    },

    async getLessons(courseId: string): Promise<LessonInsightsListDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/insights/lessons', {
          params: coursePath(courseId),
        }),
      );
    },

    async getHardestQuestions(
      courseId: string,
      query: HardestQuestionsQuery,
    ): Promise<HardQuestionDto[]> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/insights/hardest-questions', {
          params: { ...coursePath(courseId), query },
        }),
      );
    },
  };
}

export type InsightsApi = ReturnType<typeof createInsightsApi>;

export function useInsightsApi(): InsightsApi {
  const api = useApi();
  return useMemo(() => createInsightsApi(api), [api]);
}
