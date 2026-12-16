export const courseKeys = {
  courses: ['tutor-courses'] as const,
  course: (courseId: string) => ['tutor-course', courseId] as const,
};
