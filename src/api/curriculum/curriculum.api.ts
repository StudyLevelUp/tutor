'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type { TutorLessonDto } from '../lessons/lessons.dto';
import type {
  CreateLessonDto,
  CreateSubunitDto,
  CreateUnitDto,
  CurriculumDto,
  UpdateSubunitDto,
  UpdateUnitDto,
} from './curriculum.dto';

/**
 * The course tree (T-STR-01..04). Every change answers with the whole new
 * tree, except creating a lesson, which answers with the lesson.
 */
export function createCurriculumApi(api: ApiClient) {
  return {
    async get(courseId: string): Promise<CurriculumDto> {
      return unwrap(
        await api.GET('/api/v1/tutor/courses/{courseId}/curriculum', {
          params: { path: { courseId: toId(courseId) } },
        }),
      );
    },

    // ---- units ----
    async createUnit(courseId: string, body: CreateUnitDto): Promise<CurriculumDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/courses/{courseId}/units', {
          params: { path: { courseId: toId(courseId) } },
          body,
        }),
      );
    },

    async updateUnit(unitId: string, body: UpdateUnitDto): Promise<CurriculumDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/units/{unitId}', {
          params: { path: { unitId: toId(unitId) } },
          body,
        }),
      );
    },

    async removeUnit(unitId: string): Promise<CurriculumDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/units/{unitId}', {
          params: { path: { unitId: toId(unitId) } },
        }),
      );
    },

    async reorderUnits(courseId: string, orderedIds: string[]): Promise<CurriculumDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/courses/{courseId}/units/order', {
          params: { path: { courseId: toId(courseId) } },
          body: { orderedIds },
        }),
      );
    },

    // ---- subunits ----
    async createSubunit(unitId: string, body: CreateSubunitDto): Promise<CurriculumDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/units/{unitId}/subunits', {
          params: { path: { unitId: toId(unitId) } },
          body,
        }),
      );
    },

    async updateSubunit(subunitId: string, body: UpdateSubunitDto): Promise<CurriculumDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/subunits/{subunitId}', {
          params: { path: { subunitId: toId(subunitId) } },
          body,
        }),
      );
    },

    async removeSubunit(subunitId: string): Promise<CurriculumDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/subunits/{subunitId}', {
          params: { path: { subunitId: toId(subunitId) } },
        }),
      );
    },

    async reorderSubunits(unitId: string, orderedIds: string[]): Promise<CurriculumDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/units/{unitId}/subunits/order', {
          params: { path: { unitId: toId(unitId) } },
          body: { orderedIds },
        }),
      );
    },

    // ---- lessons (their place in the tree; content is in ../lessons) ----
    async createLesson(subunitId: string, body: CreateLessonDto): Promise<TutorLessonDto> {
      return unwrap(
        await api.POST('/api/v1/tutor/subunits/{subunitId}/lessons', {
          params: { path: { subunitId: toId(subunitId) } },
          body,
        }),
      );
    },

    async removeLesson(lessonId: string): Promise<CurriculumDto> {
      return unwrap(
        await api.DELETE('/api/v1/tutor/lessons/{lessonId}', {
          params: { path: { lessonId: toId(lessonId) } },
        }),
      );
    },

    async reorderLessons(subunitId: string, orderedIds: string[]): Promise<CurriculumDto> {
      return unwrap(
        await api.PUT('/api/v1/tutor/subunits/{subunitId}/lessons/order', {
          params: { path: { subunitId: toId(subunitId) } },
          body: { orderedIds },
        }),
      );
    },
  };
}

export type CurriculumApi = ReturnType<typeof createCurriculumApi>;

export function useCurriculumApi(): CurriculumApi {
  const api = useApi();
  return useMemo(() => createCurriculumApi(api), [api]);
}
