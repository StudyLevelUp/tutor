export const quizKeys = {
  quizzes: (courseId: string) => ['tutor-quizzes', courseId] as const,
  quiz: (quizId: string) => ['tutor-quiz', quizId] as const,
  quizPreview: (quizId: string) => ['tutor-quiz-preview', quizId] as const,
};
