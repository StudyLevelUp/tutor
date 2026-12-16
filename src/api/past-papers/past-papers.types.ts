import type { JsonBody } from '../core/request';

/** A new past paper question: year, number and optional text, topic and chapter. */
export type NewPastPaperQuestion = Omit<
  JsonBody<'/api/v1/tutor/lessons/{lessonId}/past-paper-questions', 'post'>,
  'file'
>;
