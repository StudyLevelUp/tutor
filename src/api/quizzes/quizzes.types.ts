import type { CreateQuizDto, TutorQuizDto, TutorQuizQuestionDto } from './quizzes.dto';

/** DRAFT or PUBLISHED. */
export type QuizStatus = TutorQuizDto['status'];

/** Where a new quiz goes: the end of the course, or a practice quiz on one lesson. */
export type NewQuizTarget = { courseId: string } | { lessonId: string };

/** Title and, for course quizzes, whether students must pass it. */
export type NewQuizFields = CreateQuizDto;

export type QuizOption = TutorQuizQuestionDto['options'][number];
