import type { CourseSubmissionDto, ReadinessItemDto } from './publishing.dto';

/** The status changes a tutor can ask for. */
export type PublishAction = 'submit' | 'withdraw' | 'unpublish' | 'republish';

/** One readiness requirement (title, thumbnail, required quiz...). */
export type ReadinessKey = ReadinessItemDto['key'];

/** The reviewer's decision on a submission (null while it waits for review). */
export type SubmissionDecision = CourseSubmissionDto['decision'];
