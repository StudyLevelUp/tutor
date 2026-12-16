'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload } from '../core/multipart';
import { toId } from '../core/request';
import type {
  QuizImportResultDto,
  QuizPreviewDto,
  QuizQuestionInputDto,
  TutorQuizDto,
  TutorQuizQuestionDto,
  TutorQuizSummaryDto,
  UpdateQuizDto,
  UpdateQuizQuestionDto,
} from './quizzes.dto';
import type { NewQuizFields, NewQuizTarget } from './quizzes.types';

const quizPath = (quizId: string) => ({ params: { path: { quizId: toId(quizId) } } });
const questionPath = (questionId: string) => ({
  params: { path: { questionId: toId(questionId) } },
});

/** Quizzes and their questions (T-QZ-01..12). */
export function createQuizzesApi(api: ApiClient) {
  return {
    /** Every quiz of a course: end-of-course quizzes and practice quizzes on lessons. */
    async listForCourse(courseId: string): Promise<TutorQuizSummaryDto[]> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/quizzes', {
          params: { path: { courseId: toId(courseId) } },
        }),
      );
    },

    /** One quiz with its questions and correct answers. */
    async get(quizId: string): Promise<TutorQuizDto> {
      return unwrap(await api.GET('/api/v1/tutor/quizzes/{quizId}', quizPath(quizId)));
    },

    /** The quiz as a student sees it. */
    async preview(quizId: string): Promise<QuizPreviewDto> {
      return unwrap(await api.GET('/api/v1/tutor/quizzes/{quizId}/preview', quizPath(quizId)));
    },

    async create(target: NewQuizTarget, body: NewQuizFields): Promise<TutorQuizDto> {
      return unwrap(
        'courseId' in target
          ? await api.POST('/api/v1/tutor/courses/{courseId}/quizzes', {
              params: { path: { courseId: toId(target.courseId) } },
              body,
            })
          : await api.POST('/api/v1/tutor/lessons/{lessonId}/quizzes', {
              params: { path: { lessonId: toId(target.lessonId) } },
              body,
            }),
      );
    },

    async update(quizId: string, body: UpdateQuizDto): Promise<TutorQuizDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/quizzes/{quizId}', { ...quizPath(quizId), body }),
      );
    },

    async remove(quizId: string): Promise<void> {
      unwrap(await api.DELETE('/api/v1/tutor/quizzes/{quizId}', quizPath(quizId)));
    },

    async publish(quizId: string): Promise<TutorQuizDto> {
      return unwrap(await api.POST('/api/v1/tutor/quizzes/{quizId}/publish', quizPath(quizId)));
    },

    async unpublish(quizId: string): Promise<TutorQuizDto> {
      return unwrap(await api.POST('/api/v1/tutor/quizzes/{quizId}/unpublish', quizPath(quizId)));
    },

    // ---- questions ----
    async addQuestion(quizId: string, body: QuizQuestionInputDto): Promise<TutorQuizQuestionDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/quizzes/{quizId}/questions', { ...quizPath(quizId), body }),
      );
    },

    async updateQuestion(
      questionId: string,
      body: UpdateQuizQuestionDto,
    ): Promise<TutorQuizQuestionDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/quiz-questions/{questionId}', {
          ...questionPath(questionId),
          body,
        }),
      );
    },

    async removeQuestion(questionId: string): Promise<void> {
      unwrap(
        await api.DELETE('/api/v1/tutor/quiz-questions/{questionId}', questionPath(questionId)),
      );
    },

    async uploadQuestionImage(questionId: string, file: File): Promise<TutorQuizQuestionDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/quiz-questions/{questionId}/image', {
          ...questionPath(questionId),
          ...fileUpload(file),
        }),
      );
    },

    async removeQuestionImage(questionId: string): Promise<TutorQuizQuestionDto> {
      return unwrap(
        await api.DELETE(
          '/api/v1/tutor/quiz-questions/{questionId}/image',
          questionPath(questionId),
        ),
      );
    },

    async reorderQuestions(quizId: string, orderedIds: string[]): Promise<TutorQuizDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/quizzes/{quizId}/questions/order', {
          ...quizPath(quizId),
          body: { orderedIds },
        }),
      );
    },

    /** Adds the questions of a CSV file; row errors come back in ApiError.details. */
    async importQuestions(quizId: string, file: File): Promise<QuizImportResultDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/quizzes/{quizId}/questions/import', {
          ...quizPath(quizId),
          ...fileUpload(file),
        }),
      );
    },
  };
}

export type QuizzesApi = ReturnType<typeof createQuizzesApi>;

export function useQuizzesApi(): QuizzesApi {
  const api = useApi();
  return useMemo(() => createQuizzesApi(api), [api]);
}
