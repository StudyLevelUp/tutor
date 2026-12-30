import type { TutorCourseSummaryDto } from '@/api/courses';

export type CourseStatus = TutorCourseSummaryDto['status'];

export const COURSE_STATUSES: CourseStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'CHANGES_REQUESTED',
  'PUBLISHED',
  'UNPUBLISHED',
];

/** While the team is reviewing, the course can't be edited (T-PUB-02). */
export function isLocked(status: CourseStatus): boolean {
  return status === 'SUBMITTED';
}
