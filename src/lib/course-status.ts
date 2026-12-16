import type { TutorCourseSummaryDto } from '@/api/courses';

export type CourseStatus = TutorCourseSummaryDto['status'];

export const COURSE_STATUSES: CourseStatus[] = [
  'DRAFT',
  'SUBMITTED',
  'CHANGES_REQUESTED',
  'PUBLISHED',
  'UNPUBLISHED',
];

/** Badge colour per review status (T-CRS-06). */
export function statusTone(
  status: CourseStatus,
): 'neutral' | 'primary' | 'success' | 'warning' | 'danger' {
  switch (status) {
    case 'DRAFT':
      return 'neutral';
    case 'SUBMITTED':
      return 'primary';
    case 'CHANGES_REQUESTED':
      return 'warning';
    case 'PUBLISHED':
      return 'success';
    case 'UNPUBLISHED':
      return 'danger';
  }
}

/** While the team is reviewing, the course can't be edited (T-PUB-02). */
export function isLocked(status: CourseStatus): boolean {
  return status === 'SUBMITTED';
}
