export const publishingKeys = {
  readiness: (courseId: string) => ['course-readiness', courseId] as const,
  submissions: (courseId: string) => ['course-submissions', courseId] as const,
};
