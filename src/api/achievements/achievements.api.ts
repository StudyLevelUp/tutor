'use client';

import { useMemo } from 'react';
import { useApi } from '../core/api-context';
import { unwrap, type ApiClient } from '../core/http-client';
import { toId } from '../core/request';
import type {
  SaveAchievementDto,
  TutorAchievementDto,
  UpdateAchievementDto,
} from './achievements.dto';

const achievementPath = (achievementId: string) => ({
  params: { path: { achievementId: toId(achievementId) } },
});

export function createAchievementsApi(api: ApiClient) {
  return {
    async list(): Promise<TutorAchievementDto[]> {
      return unwrap(await api.GET('/api/v1/tutor/achievements'));
    },

    async create(body: SaveAchievementDto): Promise<TutorAchievementDto> {
      return unwrap(await api.POST('/api/v1/tutor/achievements', { body }));
    },

    async update(achievementId: string, body: UpdateAchievementDto): Promise<TutorAchievementDto> {
      return unwrap(
        await api.PATCH('/api/v1/tutor/achievements/{achievementId}', {
          ...achievementPath(achievementId),
          body,
        }),
      );
    },

    async remove(achievementId: string): Promise<void> {
      unwrap(
        await api.DELETE(
          '/api/v1/tutor/achievements/{achievementId}',
          achievementPath(achievementId),
        ),
      );
    },

    async reorder(orderedIds: string[]): Promise<TutorAchievementDto[]> {
      return unwrap(await api.PUT('/api/v1/tutor/achievements/order', { body: { orderedIds } }));
    },
  };
}

export type AchievementsApi = ReturnType<typeof createAchievementsApi>;

export function useAchievementsApi(): AchievementsApi {
  const api = useApi();
  return useMemo(() => createAchievementsApi(api), [api]);
}
