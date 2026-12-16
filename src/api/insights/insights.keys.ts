export const insightKeys = {
  /** One summary row per course (dashboard). */
  insights: ['tutor-insights'] as const,
  courseInsights: (courseId: string) => ['course-insights', courseId] as const,
  lessonInsights: (courseId: string) => ['lesson-insights', courseId] as const,
  hardestQuestions: (courseId: string) => ['hardest-questions', courseId] as const,
};
