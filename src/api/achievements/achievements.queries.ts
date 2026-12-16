'use client';

import { useQuery } from '@tanstack/react-query';
import { useAchievementsApi } from './achievements.api';
import { achievementKeys } from './achievements.keys';

export function useAchievements() {
  const achievements = useAchievementsApi();
  return useQuery({
    queryKey: achievementKeys.achievements,
    queryFn: () => achievements.list(),
  });
}
