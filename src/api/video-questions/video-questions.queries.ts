'use client';

import { useQuery } from '@tanstack/react-query';
import { useVideoQuestionsApi } from './video-questions.api';
import { videoQuestionKeys } from './video-questions.keys';

/** The questions inside a lesson's video, with how students did. */
export function useVideoQuestions(lessonId: string, videoId: string | null) {
  const questions = useVideoQuestionsApi();
  return useQuery({
    queryKey: videoQuestionKeys.videoQuestions(lessonId, videoId),
    queryFn: () => questions.list(lessonId),
  });
}
