'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { fileUpload } from '../core/multipart';
import type { TutorProfileDto, TutorPublicProfileDto, UpdateTutorProfileDto } from './profile.dto';

/** The signed-in tutor's profile (T-PRF-01..04). */
export function createProfileApi(api: ApiClient) {
  return {
    async get(): Promise<TutorProfileDto> {
      return unwrap(await api.GET('/api/v1/tutor/profile'));
    },

    async update(body: UpdateTutorProfileDto): Promise<TutorProfileDto> {
      return unwrap(await api.PATCH('/api/v1/tutor/profile', { body }));
    },

    async uploadPhoto(file: File): Promise<TutorProfileDto> {
      return unwrap(await api.PUT('/api/v1/tutor/profile/photo', fileUpload(file)));
    },

    async removePhoto(): Promise<TutorProfileDto> {
      return unwrap(await api.DELETE('/api/v1/tutor/profile/photo'));
    },

    /** The public profile page exactly as students will see it. */
    async getPublicPreview(): Promise<TutorPublicProfileDto> {
      return unwrap(await api.GET('/api/v1/tutor/profile/public-preview'));
    },
  };
}

export type ProfileApi = ReturnType<typeof createProfileApi>;

export function useProfileApi(): ProfileApi {
  const api = useApi();
  return useMemo(() => createProfileApi(api), [api]);
}
