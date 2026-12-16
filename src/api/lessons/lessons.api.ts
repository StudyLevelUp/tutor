'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload, formUpload } from '../core/multipart';
import { toId } from '../core/request';
import type { VideoStatusDto } from '../videos/videos.dto';
import type { TutorLessonDto, UpdateAttachmentDto, UpdateLessonDto } from './lessons.dto';
import type { NewAttachmentFields } from './lessons.types';

const lessonPath = (lessonId: string) => ({ params: { path: { lessonId: toId(lessonId) } } });
const attachmentPath = (attachmentId: string) => ({
  params: { path: { attachmentId: toId(attachmentId) } },
});

/** A lesson, its video and its files. Changes answer with the whole lesson. */
export function createLessonsApi(api: ApiClient) {
  return {
    /** A lesson with its video and files. */
    async get(lessonId: string): Promise<TutorLessonDto> {
      return unwrap(await api.GET('/api/v1/tutor/lessons/{lessonId}', lessonPath(lessonId)));
    },

    async update(lessonId: string, body: UpdateLessonDto): Promise<TutorLessonDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/lessons/{lessonId}', { ...lessonPath(lessonId), body }),
      );
    },

    // ---- video ----
    /** Uses an uploaded video for the lesson; answers with the video's processing status. */
    async attachVideo(lessonId: string, videoId: string): Promise<VideoStatusDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/lessons/{lessonId}/video', {
          ...lessonPath(lessonId),
          body: { videoId },
        }),
      );
    },

    async removeVideo(lessonId: string): Promise<TutorLessonDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/lessons/{lessonId}/video', lessonPath(lessonId)),
      );
    },

    // ---- files (attachments) ----
    async addAttachment(
      lessonId: string,
      fields: NewAttachmentFields,
      file: File,
    ): Promise<TutorLessonDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/lessons/{lessonId}/attachments', {
          ...lessonPath(lessonId),
          ...formUpload({ file: '', ...fields }, file),
        }),
      );
    },

    async updateAttachment(
      attachmentId: string,
      body: UpdateAttachmentDto,
    ): Promise<TutorLessonDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/attachments/{attachmentId}', {
          ...attachmentPath(attachmentId),
          body,
        }),
      );
    },

    async replaceAttachmentFile(attachmentId: string, file: File): Promise<TutorLessonDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/attachments/{attachmentId}/file', {
          ...attachmentPath(attachmentId),
          ...fileUpload(file),
        }),
      );
    },

    async removeAttachment(attachmentId: string): Promise<TutorLessonDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/attachments/{attachmentId}', attachmentPath(attachmentId)),
      );
    },

    async reorderAttachments(lessonId: string, orderedIds: string[]): Promise<TutorLessonDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/lessons/{lessonId}/attachments/order', {
          ...lessonPath(lessonId),
          body: { orderedIds },
        }),
      );
    },
  };
}

export type LessonsApi = ReturnType<typeof createLessonsApi>;

export function useLessonsApi(): LessonsApi {
  const api = useApi();
  return useMemo(() => createLessonsApi(api), [api]);
}
