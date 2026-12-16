'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload } from '../core/multipart';
import { toId } from '../core/request';
import type { VideoStatusDto } from '../videos/videos.dto';
import type {
  CreateCourseDto,
  TutorCourseDto,
  TutorCourseSummaryDto,
  UpdateCourseDto,
} from './courses.dto';

const coursePath = (courseId: string) => ({ params: { path: { courseId: toId(courseId) } } });

/** The signed-in tutor's courses and their media (T-CRS-*, T-VID-08). */
export function createCoursesApi(api: ApiClient) {
  return {
    /** My courses with status, enrolments and rating (T-CRS-06). */
    async list(): Promise<TutorCourseSummaryDto[]> {
      return unwrap(await api.GET('/api/v1/tutor/courses'));
    },

    async get(courseId: string): Promise<TutorCourseDto> {
      return unwrap(await api.GET('/api/v1/tutor/courses/{courseId}', coursePath(courseId)));
    },

    async create(body: CreateCourseDto): Promise<TutorCourseDto> {
      return unwrap(await api.POST('/api/v1/tutor/courses', { body }));
    },

    async update(courseId: string, body: UpdateCourseDto): Promise<TutorCourseDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/courses/{courseId}', { ...coursePath(courseId), body }),
      );
    },

    async remove(courseId: string): Promise<void> {
      unwrap(await api.DELETE('/api/v1/tutor/courses/{courseId}', coursePath(courseId)));
    },

    /** A draft copy of the course (structure and content, no students). */
    async duplicate(courseId: string): Promise<TutorCourseDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/courses/{courseId}/duplicate', coursePath(courseId)),
      );
    },

    async unpublish(courseId: string): Promise<TutorCourseDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/courses/{courseId}/unpublish', coursePath(courseId)),
      );
    },

    async uploadThumbnail(courseId: string, file: File): Promise<TutorCourseDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/courses/{courseId}/thumbnail', {
          ...coursePath(courseId),
          ...fileUpload(file),
        }),
      );
    },

    async removeThumbnail(courseId: string): Promise<TutorCourseDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/courses/{courseId}/thumbnail', coursePath(courseId)),
      );
    },

    /** Uses an uploaded video as the course's free preview. */
    async attachPreviewVideo(courseId: string, videoId: string): Promise<VideoStatusDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/courses/{courseId}/preview-video', {
          ...coursePath(courseId),
          body: { videoId },
        }),
      );
    },

    async removePreviewVideo(courseId: string): Promise<TutorCourseDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/courses/{courseId}/preview-video', coursePath(courseId)),
      );
    },

    /** The series question PDF (T-VID-08). */
    async uploadQuestionDocument(courseId: string, file: File): Promise<TutorCourseDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/courses/{courseId}/question-document', {
          ...coursePath(courseId),
          ...fileUpload(file),
        }),
      );
    },

    async removeQuestionDocument(courseId: string): Promise<TutorCourseDto> {
      return unwrap(
        await api.DELETE(
          '/api/v1/tutor/courses/{courseId}/question-document',
          coursePath(courseId),
        ),
      );
    },
  };
}

export type CoursesApi = ReturnType<typeof createCoursesApi>;

export function useCoursesApi(): CoursesApi {
  const api = useApi();
  return useMemo(() => createCoursesApi(api), [api]);
}
