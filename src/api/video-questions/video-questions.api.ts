'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { LessonVideoQuestionsDto, VideoQuestionInputDto } from './video-questions.dto';

const lessonPath = (lessonId: string) => ({ params: { path: { lessonId: toId(lessonId) } } });
const questionPath = (lessonId: string, questionId: string) => ({
  params: { path: { lessonId: toId(lessonId), questionId: toId(questionId) } },
});

/** Questions inside a lesson's video. Every change answers with the whole list. */
export function createVideoQuestionsApi(api: ApiClient) {
  return {
    async list(lessonId: string): Promise<LessonVideoQuestionsDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/lessons/{lessonId}/video-questions', lessonPath(lessonId)),
      );
    },

    async create(lessonId: string, body: VideoQuestionInputDto): Promise<LessonVideoQuestionsDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/lessons/{lessonId}/video-questions', {
          ...lessonPath(lessonId),
          body,
        }),
      );
    },

    async update(
      lessonId: string,
      questionId: string,
      body: VideoQuestionInputDto,
    ): Promise<LessonVideoQuestionsDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/lessons/{lessonId}/video-questions/{questionId}', {
          ...questionPath(lessonId, questionId),
          body,
        }),
      );
    },

    async remove(lessonId: string, questionId: string): Promise<LessonVideoQuestionsDto> {
      return unwrap(
        await api.DELETE(
          '/api/v1/tutor/lessons/{lessonId}/video-questions/{questionId}',
          questionPath(lessonId, questionId),
        ),
      );
    },

    /** The times are right for the new video too. */
    async confirmTimes(lessonId: string): Promise<LessonVideoQuestionsDto> {
      return unwrap(
        await api.POST(
          '/api/v1/tutor/lessons/{lessonId}/video-questions/confirm-times',
          lessonPath(lessonId),
        ),
      );
    },
  };
}

export type VideoQuestionsApi = ReturnType<typeof createVideoQuestionsApi>;

export function useVideoQuestionsApi(): VideoQuestionsApi {
  const api = useApi();
  return useMemo(() => createVideoQuestionsApi(api), [api]);
}
