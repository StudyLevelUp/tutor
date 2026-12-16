import type { MultipartFields } from '../core/request';
import type { TutorAttachmentDto, TutorLessonDto } from './lessons.dto';

/** Name and kind of a new lesson file; the file itself is sent alongside. */
export type NewAttachmentFields = MultipartFields<
  '/api/v1/tutor/lessons/{lessonId}/attachments',
  'post'
>;

/** NOTES, PAST_PAPER, ... */
export type AttachmentKind = TutorAttachmentDto['kind'];

/** The lesson's video, when one is attached. */
export type LessonVideo = NonNullable<TutorLessonDto['video']>;
