'use client';

import { useQuery } from '@tanstack/react-query';
import { useProfileApi } from './profile.api';
import { profileKeys } from './profile.keys';
import type { ProfileCompleteness } from './profile.types';

export function useTutorProfile() {
  const profile = useProfileApi();
  return useQuery({
    queryKey: profileKeys.profile,
    queryFn: () => profile.get(),
  });
}

/** The public profile as students see it; always re-read. */
export function usePublicPreview() {
  const profile = useProfileApi();
  return useQuery({
    queryKey: profileKeys.publicPreview,
    queryFn: () => profile.getPublicPreview(),
    staleTime: 0,
  });
}

/** Onboarding (§7.4 dashboard): what a complete public profile needs. */
export function profileComplete(profile: {
  bio: ProfileCompleteness['bio'];
  photoUrl: ProfileCompleteness['photoUrl'];
  subjects: unknown[];
}): boolean {
  return Boolean(profile.bio?.trim()) && profile.photoUrl !== null && profile.subjects.length > 0;
}
