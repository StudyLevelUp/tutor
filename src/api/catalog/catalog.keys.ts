export const catalogKeys = {
  subjects: ['subjects'] as const,
  syllabus: (subjectId: number) => ['syllabus', subjectId] as const,
};
