export const videoQuestionKeys = {
  /** With the video: another one means the times need a check. */
  videoQuestions: (lessonId: string, videoId: string | null) =>
    ['video-questions', lessonId, videoId] as const,
};
