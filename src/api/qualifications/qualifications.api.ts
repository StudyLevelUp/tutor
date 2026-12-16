'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload } from '../core/multipart';
import { toId } from '../core/request';
import type {
  CreateQualificationDto,
  QualificationDto,
  UpdateQualificationDto,
} from './qualifications.dto';

const qualificationPath = (qualificationId: string) => ({
  params: { path: { qualificationId: toId(qualificationId) } },
});

/** The tutor's qualifications and their documents. */
export function createQualificationsApi(api: ApiClient) {
  return {
    async list(): Promise<QualificationDto[]> {
      return unwrap(await api.GET('/api/v1/tutor/qualifications'));
    },

    async create(body: CreateQualificationDto): Promise<QualificationDto> {
      return unwrap(await api.POST('/api/v1/tutor/qualifications', { body }));
    },

    async update(qualificationId: string, body: UpdateQualificationDto): Promise<QualificationDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/qualifications/{qualificationId}', {
          ...qualificationPath(qualificationId),
          body,
        }),
      );
    },

    async remove(qualificationId: string): Promise<void> {
      unwrap(
        await api.DELETE(
          '/api/v1/tutor/qualifications/{qualificationId}',
          qualificationPath(qualificationId),
        ),
      );
    },

    async reorder(orderedIds: string[]): Promise<QualificationDto[]> {
      return unwrap(await api.PUT('/api/v1/tutor/qualifications/order', { body: { orderedIds } }));
    },

    async addDocument(qualificationId: string, file: File): Promise<QualificationDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/qualifications/{qualificationId}/documents', {
          ...qualificationPath(qualificationId),
          ...fileUpload(file),
        }),
      );
    },

    async removeDocument(qualificationId: string, documentId: string): Promise<QualificationDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/qualifications/{qualificationId}/documents/{documentId}', {
          params: {
            path: { qualificationId: toId(qualificationId), documentId: toId(documentId) },
          },
        }),
      );
    },
  };
}

export type QualificationsApi = ReturnType<typeof createQualificationsApi>;

export function useQualificationsApi(): QualificationsApi {
  const api = useApi();
  return useMemo(() => createQualificationsApi(api), [api]);
}
