'use client';

import { useQuery } from '@tanstack/react-query';
import { usePastPapersApi } from './past-papers.api';
import { pastPaperKeys } from './past-papers.keys';

/** The past paper questions of a lesson. */
export function usePastPaperQuestions(lessonId: string) {
  const pastPapers = usePastPapersApi();
  return useQuery({
    queryKey: pastPaperKeys.pastPaperQuestions(lessonId),
    queryFn: () => pastPapers.list(lessonId),
  });
}
