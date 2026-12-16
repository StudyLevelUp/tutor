'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { TutorCourseDto } from '../courses/courses.dto';
import type { CourseSubmissionDto, ReadinessDto } from './publishing.dto';
import type { PublishAction } from './publishing.types';

const coursePath = (courseId: string) => ({ params: { path: { courseId: toId(courseId) } } });

const ACTION_PATHS = {
  submit: '/api/v1/tutor/courses/{courseId}/submit',
  withdraw: '/api/v1/tutor/courses/{courseId}/withdraw',
  unpublish: '/api/v1/tutor/courses/{courseId}/unpublish',
  republish: '/api/v1/tutor/courses/{courseId}/republish',
} as const satisfies Record<PublishAction, string>;

/** Getting a course reviewed and published (T-PUB-01..05). */
export function createPublishingApi(api: ApiClient) {
  return {
    /** What is still missing before the course can be submitted. */
    async getReadiness(courseId: string): Promise<ReadinessDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/readiness', coursePath(courseId)),
      );
    },

    /** Past review submissions with the reviewers' decisions. */
    async listSubmissions(courseId: string): Promise<CourseSubmissionDto[]> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/submissions', coursePath(courseId)),
      );
    },

    /** Submit for review, withdraw a submission, unpublish or republish. */
    async act(courseId: string, action: PublishAction): Promise<TutorCourseDto> {
      return unwrap(await api.POST(ACTION_PATHS[action], coursePath(courseId)));
    },
  };
}

export type PublishingApi = ReturnType<typeof createPublishingApi>;

export function usePublishingApi(): PublishingApi {
  const api = useApi();
  return useMemo(() => createPublishingApi(api), [api]);
}
