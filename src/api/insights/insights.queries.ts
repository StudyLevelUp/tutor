'use client';

import { useQuery } from '@tanstack/react-query';
import { useInsightsApi } from './insights.api';
import { insightKeys } from './insights.keys';

/** One summary row per course (dashboard). Always fresh. */
export function useCourseSummaries() {
  const insights = useInsightsApi();
  return useQuery({
    queryKey: insightKeys.insights,
    queryFn: () => insights.listCourseSummaries(),
    staleTime: 0,
  });
}

/** Statistics of one course. `fresh` re-reads it every time the page opens. */
export function useCourseInsights(courseId: string, { fresh = false }: { fresh?: boolean } = {}) {
  const insights = useInsightsApi();
  return useQuery({
    queryKey: insightKeys.courseInsights(courseId),
    queryFn: () => insights.getCourse(courseId),
    ...(fresh ? { staleTime: 0 } : {}),
  });
}

export function useLessonInsights(courseId: string) {
  const insights = useInsightsApi();
  return useQuery({
    queryKey: insightKeys.lessonInsights(courseId),
    queryFn: () => insights.getLessons(courseId),
  });
}

/** The questions most students got wrong in one quiz; nothing loads until a quiz is chosen. */
export function useHardestQuestions(courseId: string, quizId: string) {
  const insights = useInsightsApi();
  return useQuery({
    queryKey: [...insightKeys.hardestQuestions(courseId), quizId],
    queryFn: () => insights.getHardestQuestions(courseId, { quizId, limit: 10, minAnswers: 1 }),
    enabled: quizId !== '',
  });
}
