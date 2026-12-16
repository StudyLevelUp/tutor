import type { TutorCourseDto } from './courses.dto';

/** Lifecycle status of a course (DRAFT, IN_REVIEW, PUBLISHED, ...). */
export type CourseStatusValue = TutorCourseDto['status'];

/** The series question PDF attached to a course (T-VID-08), when there is one. */
export type CourseQuestionDocument = NonNullable<TutorCourseDto['questionDocument']>;
