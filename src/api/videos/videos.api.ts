'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  DirectVideoUploadDto,
  InitiateVideoUploadDto,
  PlaybackDto,
  UploadSessionDto,
  VideoStatusDto,
  VideoUploadOptionsDto,
} from './videos.dto';
import type { PartUrl } from './videos.types';

const videoPath = (videoId: string) => ({ params: { path: { videoId: toId(videoId) } } });
const uploadPath = (uploadId: string) => ({ params: { path: { uploadId } } });

/**
 * Videos and their uploads: resumable parts straight to storage with presigned
 * URLs, or one direct upload to Mux. These calls only manage the uploads.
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
    /** How to upload: `storage` (resumable parts below) or `mux` (direct upload). */
    async getUploadOptions(): Promise<VideoUploadOptionsDto> {
      return unwrap(await api.GET('/api/v1/tutor/video-uploads/options'));
    },

    /** Creates the video and a one-time Mux upload URL; the file is then PUT to Mux. */
    async initiateDirectUpload(body: InitiateVideoUploadDto): Promise<DirectVideoUploadDto> {
      return unwrap(await api.POST('/api/v1/tutor/video-uploads/direct', { body }));
    },

    /** After the file reached Mux: confirms it (UPLOADING means ask again shortly). */
    async completeDirectUpload(videoId: string): Promise<VideoStatusDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/video-uploads/direct/{videoId}/complete', videoPath(videoId)),
      );
    },

    /** Cancels a direct upload Mux has not received yet; the video is deleted. */
    async abortDirectUpload(videoId: string): Promise<void> {
      unwrap(
        await api.POST('/api/v1/tutor/video-uploads/direct/{videoId}/abort', videoPath(videoId)),
      );
    },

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
