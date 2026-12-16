'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { CreateChapterDto, UpdateChapterDto, VideoChaptersDto } from './chapters.dto';

const chapterPath = (chapterId: string) => ({ params: { path: { chapterId: toId(chapterId) } } });

/** A video's chapters. Every change answers with the video's whole chapter list. */
export function createChaptersApi(api: ApiClient) {
  return {
    async list(videoId: string): Promise<VideoChaptersDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/videos/{videoId}/chapters', {
          params: { path: { videoId: toId(videoId) } },
        }),
      );
    },

    async create(videoId: string, body: CreateChapterDto): Promise<VideoChaptersDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/videos/{videoId}/chapters', {
          params: { path: { videoId: toId(videoId) } },
          body,
        }),
      );
    },

    async update(chapterId: string, body: UpdateChapterDto): Promise<VideoChaptersDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/chapters/{chapterId}', { ...chapterPath(chapterId), body }),
      );
    },

    async remove(chapterId: string): Promise<VideoChaptersDto> {
      return unwrap(await api.DELETE('/api/v1/tutor/chapters/{chapterId}', chapterPath(chapterId)));
    },
  };
}

export type ChaptersApi = ReturnType<typeof createChaptersApi>;

export function useChaptersApi(): ChaptersApi {
  const api = useApi();
  return useMemo(() => createChaptersApi(api), [api]);
}
