import type { QueryParams } from '../core/request';

/** Which quiz, how many questions and how many answers a question needs to count. */
export type HardestQuestionsQuery = QueryParams<
  '/api/v1/tutor/courses/{courseId}/insights/hardest-questions',
  'get'
>;
