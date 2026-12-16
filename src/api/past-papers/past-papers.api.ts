'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload, formUpload } from '../core/multipart';
import { toId } from '../core/request';
import type { LessonPastPaperQuestionsDto, UpdatePastPaperQuestionDto } from './past-papers.dto';
import type { NewPastPaperQuestion } from './past-papers.types';

const lessonPath = (lessonId: string) => ({ params: { path: { lessonId: toId(lessonId) } } });
const ppqPath = (ppqId: string) => ({ params: { path: { ppqId: toId(ppqId) } } });

/** A lesson's past paper questions. Every change answers with the lesson's whole list. */
export function createPastPapersApi(api: ApiClient) {
  return {
    async list(lessonId: string): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        await api.GET(
          '/api/v1/tutor/lessons/{lessonId}/past-paper-questions',
          lessonPath(lessonId),
        ),
      );
    },

    /**
     * Adds a question. With an image it is sent as multipart (empty fields
     * left out); without one, as JSON.
     */
    async create(
      lessonId: string,
      fields: NewPastPaperQuestion,
      image?: File | null,
    ): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        image
          ? await api.POST('/api/v1/tutor/lessons/{lessonId}/past-paper-questions', {
              ...lessonPath(lessonId),
              ...formUpload(fields, image),
            })
          : await api.POST('/api/v1/tutor/lessons/{lessonId}/past-paper-questions', {
              ...lessonPath(lessonId),
              body: fields,
            }),
      );
    },

    async update(
      ppqId: string,
      body: UpdatePastPaperQuestionDto,
    ): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/past-paper-questions/{ppqId}', { ...ppqPath(ppqId), body }),
      );
    },

    async remove(ppqId: string): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(await api.DELETE('/api/v1/tutor/past-paper-questions/{ppqId}', ppqPath(ppqId)));
    },

    async uploadImage(ppqId: string, file: File): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/past-paper-questions/{ppqId}/image', {
          ...ppqPath(ppqId),
          ...fileUpload(file),
        }),
      );
    },

    async removeImage(ppqId: string): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/past-paper-questions/{ppqId}/image', ppqPath(ppqId)),
      );
    },

    async reorder(lessonId: string, orderedIds: string[]): Promise<LessonPastPaperQuestionsDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/lessons/{lessonId}/past-paper-questions/order', {
          ...lessonPath(lessonId),
          body: { orderedIds },
        }),
      );
    },
  };
}

export type PastPapersApi = ReturnType<typeof createPastPapersApi>;

export function usePastPapersApi(): PastPapersApi {
  const api = useApi();
  return useMemo(() => createPastPapersApi(api), [api]);
}
