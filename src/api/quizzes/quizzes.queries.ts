'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { courseKeys } from '../courses/courses.keys';
import { isNumericId, notRetried } from '../core/request';
import { publishingKeys } from '../publishing/publishing.keys';
import { useQuizzesApi } from './quizzes.api';
import type { TutorQuizDto, TutorQuizSummaryDto } from './quizzes.dto';
import { quizKeys } from './quizzes.keys';

/** Every quiz of a course: end-of-course quizzes and practice quizzes on lessons (T-QZ-01, 10). */
export function useQuizzes(courseId: string) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: quizKeys.quizzes(courseId),
    queryFn: () => quizzes.listForCourse(courseId),
    retry: notRetried,
  });
}

/** One quiz with its questions and correct answers. `quizId` may be invalid: 404 is not retried. */
export function useQuiz(quizId: string) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: quizKeys.quiz(quizId),
    queryFn: () => quizzes.get(quizId),
    enabled: isNumericId(quizId),
    retry: notRetried,
  });
}

/** The quiz as a student sees it; always re-read. */
export function useQuizPreview(quizId: string) {
  const quizzes = useQuizzesApi();
  return useQuery({
    queryKey: quizKeys.quizPreview(quizId),
    queryFn: () => quizzes.preview(quizId),
    staleTime: 0,
  });
}

/**
 * After a quiz changes: keep it, and refresh the list, the publish checklist
 * (required quiz) and the course ("needs review" flag).
 */
export function useStoreQuiz(courseId: string) {
  const queryClient = useQueryClient();
  return useCallback(
    (quiz: TutorQuizDto) => {
      queryClient.setQueryData(quizKeys.quiz(quiz.id), quiz);
      // The list shows the new state at once (no stale "Draft" while it refetches).
      queryClient.setQueryData<TutorQuizSummaryDto[]>(quizKeys.quizzes(courseId), (list) =>
        list?.map((item) =>
          item.id === quiz.id
            ? {
                ...item,
                title: quiz.title,
                status: quiz.status,
                isRequired: quiz.isRequired,
                passMarkPercent: quiz.passMarkPercent,
                questionCount: quiz.questionCount,
                attemptCount: quiz.attemptCount,
                updatedAt: quiz.updatedAt,
              }
            : item,
        ),
      );
      void queryClient.invalidateQueries({ queryKey: quizKeys.quizPreview(quiz.id) });
      void queryClient.invalidateQueries({ queryKey: quizKeys.quizzes(courseId) });
      void queryClient.invalidateQueries({ queryKey: publishingKeys.readiness(courseId) });
      void queryClient.invalidateQueries({ queryKey: courseKeys.course(courseId) });
    },
    [courseId, queryClient],
  );
}

/** Re-reads a quiz (after a question-level change, whose answer is only that question). */
export function useRefreshQuiz(courseId: string) {
  const quizzes = useQuizzesApi();
  const store = useStoreQuiz(courseId);
  return useCallback(
    async (quizId: string) => {
      const quiz = await quizzes.get(quizId);
      store(quiz);
      return quiz;
    },
    [quizzes, store],
  );
}
