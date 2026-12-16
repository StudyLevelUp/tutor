'use client';

import { useQuery } from '@tanstack/react-query';
import { useChaptersApi } from './chapters.api';
import { chapterKeys } from './chapters.keys';

/** The chapters of a video; nothing is loaded while there is no video. */
export function useChapters(videoId: string | null) {
  const chapters = useChaptersApi();
  return useQuery({
    queryKey: chapterKeys.chapters(videoId ?? ''),
    queryFn: () => chapters.list(videoId ?? ''),
    enabled: videoId !== null,
  });
}
