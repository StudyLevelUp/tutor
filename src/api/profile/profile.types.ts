import type { TutorProfileDto } from './profile.dto';

/** What the onboarding checklist needs from a profile. */
export type ProfileCompleteness = Pick<TutorProfileDto, 'bio' | 'photoUrl' | 'subjects'>;
