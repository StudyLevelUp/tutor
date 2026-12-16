export const chapterKeys = {
  /** Prefix of every video's chapter list (invalidate all with this). */
  all: ['chapters'] as const,
  chapters: (videoId: string) => ['chapters', videoId] as const,
};
