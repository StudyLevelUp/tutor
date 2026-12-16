import type { CourseStatus } from './course-status';

/**
 * What the tutor may change in a course right now, mirroring the API's rule
 * table (T-PUB-02, T-PUB-05):
 * - Submitted: nothing, while the team reviews it.
 * - Published: text only (titles, descriptions, chapters, question text,
 *   adding files); adding, removing, reordering or hiding content needs the
 *   course unpublished first.
 * - Unpublished: anything, but structural changes send it back for review.
 * - Draft / Changes requested: anything.
 */
export interface EditRules {
  /** Text edits are allowed. */
  canEdit: boolean;
  /** Structural edits are allowed. */
  canRestructure: boolean;
  /** Structural edits will need a new review before students see them. */
  restructureNeedsReview: boolean;
}

export function editRules(status: CourseStatus): EditRules {
  switch (status) {
    case 'SUBMITTED':
      return { canEdit: false, canRestructure: false, restructureNeedsReview: false };
    case 'PUBLISHED':
      return { canEdit: true, canRestructure: false, restructureNeedsReview: false };
    case 'UNPUBLISHED':
      return { canEdit: true, canRestructure: true, restructureNeedsReview: true };
    case 'DRAFT':
    case 'CHANGES_REQUESTED':
      return { canEdit: true, canRestructure: true, restructureNeedsReview: false };
  }
}
