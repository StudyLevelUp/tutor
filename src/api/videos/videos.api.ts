'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  InitiateVideoUploadDto,
  PlaybackDto,
  UploadSessionDto,
  VideoStatusDto,
} from './videos.dto';
import type { PartUrl } from './videos.types';

const videoPath = (videoId: string) => ({ params: { path: { videoId: toId(videoId) } } });
const uploadPath = (uploadId: string) => ({ params: { path: { uploadId } } });

/**
 * Videos and their resumable uploads. Parts go straight to storage with the
 * presigned URLs; these calls only manage the upload session.
 */
export function createVideosApi(api: ApiClient) {
  return {
    /** Processing status (polled until READY or FAILED). */
    async getStatus(videoId: string): Promise<VideoStatusDto> {
      return unwrap(await api.GET('/api/v1/tutor/videos/{videoId}', videoPath(videoId)));
    },

    /** A short-lived signed HLS URL for the tutor's own preview. */
    async getPlayback(videoId: string): Promise<PlaybackDto> {
      return unwrap(await api.GET('/api/v1/tutor/videos/{videoId}/playback', videoPath(videoId)));
    },

    // ---- uploads ----
    async initiateUpload(body: InitiateVideoUploadDto): Promise<UploadSessionDto> {
      return unwrap(await api.POST('/api/v1/tutor/video-uploads', { body }));
    },

    /** The session again, with the parts storage already has (to resume). */
    async getUpload(uploadId: string): Promise<UploadSessionDto> {
      return unwrap(await api.GET('/api/v1/tutor/video-uploads/{uploadId}', uploadPath(uploadId)));
    },

    async getPartUrls(uploadId: string, partNumbers: number[]): Promise<PartUrl[]> {
      return unwrap(
        await api.POST('/api/v1/tutor/video-uploads/{uploadId}/part-urls', {
          ...uploadPath(uploadId),
          body: { partNumbers },
        }),
      ).parts;
    },

    /** Finishes the upload; the video then starts processing. */
    async completeUpload(uploadId: string): Promise<VideoStatusDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/video-uploads/{uploadId}/complete', {
          ...uploadPath(uploadId),
          body: {},
        }),
      );
    },

    async abortUpload(uploadId: string): Promise<void> {
      unwrap(await api.POST('/api/v1/tutor/video-uploads/{uploadId}/abort', uploadPath(uploadId)));
    },
  };
}

export type VideosApi = ReturnType<typeof createVideosApi>;

export function useVideosApi(): VideosApi {
  const api = useApi();
  return useMemo(() => createVideosApi(api), [api]);
}
