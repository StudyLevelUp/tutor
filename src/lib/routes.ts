/** Tutor App paths (locale-free; the i18n Link adds the prefix). */
export const routes = {
  dashboard: '/',
  login: '/login',
  profile: '/profile',
  profilePreview: '/profile/preview',
  qualifications: '/qualifications',
  courses: '/courses',
  newCourse: '/courses/new',
  course: (courseId: string) => `/courses/${courseId}`,
  curriculum: (courseId: string) => `/courses/${courseId}/curriculum`,
  lesson: (courseId: string, lessonId: string) => `/courses/${courseId}/lessons/${lessonId}`,
  quizzes: (courseId: string) => `/courses/${courseId}/quizzes`,
  quiz: (courseId: string, quizId: string) => `/courses/${courseId}/quizzes/${quizId}`,
  pricing: (courseId: string) => `/courses/${courseId}/pricing`,
  publish: (courseId: string) => `/courses/${courseId}/publish`,
  insights: (courseId: string) => `/courses/${courseId}/insights`,
  reviews: (courseId: string) => `/courses/${courseId}/reviews`,
  reports: (courseId: string) => `/courses/${courseId}/reports`,
  settings: '/settings',
} as const;

/** Lesson and quiz editors fill the screen: the side menu is hidden there. */
export function isFullScreenPath(pathname: string): boolean {
  return /^\/courses\/\d+\/(lessons|quizzes)\/[^/]+\/?$/.test(pathname);
}
