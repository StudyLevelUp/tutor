import type { CreateCourseDto, TutorCourseDto } from '@/api/courses';
import type { useTranslations } from 'next-intl';
import { z } from 'zod';

/** Limits from the API's course DTOs. */
export const COURSE_LIMITS = {
  title: 150,
  shortDescription: 300,
  fullDescription: 10_000,
  outcomes: 20,
  outcome: 300,
} as const;

export const STREAMS = [
  'PHYSICAL_SCIENCE',
  'BIOLOGICAL_SCIENCE',
  'COMMERCE',
  'ARTS',
  'TECHNOLOGY',
] as const;
export const MEDIUMS = ['SINHALA', 'ENGLISH', 'TAMIL'] as const;
export const PPQ_MODES = ['ON_SCREEN', 'DOCUMENT', 'BOTH'] as const;

type Translate = ReturnType<typeof useTranslations<'courses.form'>>;

/** The course form, shared by Create course and the editor (T-CRS-01, 02, T-PPQ-01). */
export function courseSchema(t: Translate) {
  return z.object({
    title: z
      .string()
      .trim()
      .min(3, t('titleRequired'))
      .max(COURSE_LIMITS.title, t('tooLong', { max: COURSE_LIMITS.title })),
    subjectId: z.string().regex(/^\d+$/, t('subjectRequired')),
    shortDescription: z
      .string()
      .trim()
      .max(COURSE_LIMITS.shortDescription, t('tooLong', { max: COURSE_LIMITS.shortDescription })),
    fullDescription: z
      .string()
      .trim()
      .max(COURSE_LIMITS.fullDescription, t('tooLong', { max: COURSE_LIMITS.fullDescription })),
    learningOutcomes: z
      .array(
        z.object({
          value: z
            .string()
            .trim()
            .max(COURSE_LIMITS.outcome, t('tooLong', { max: COURSE_LIMITS.outcome }))
            .refine((value) => value === '' || value.length >= 2, t('outcomeTooShort')),
        }),
      )
      .max(COURSE_LIMITS.outcomes),
    targetStream: z.enum(STREAMS),
    targetExamYear: z
      .string()
      .trim()
      .refine(
        (value) =>
          value === '' || (/^\d{4}$/.test(value) && Number(value) >= 2020 && Number(value) <= 2100),
        t('examYearInvalid'),
      ),
    medium: z.enum(MEDIUMS),
    ppqDisplayMode: z.enum(PPQ_MODES),
  });
}

export type CourseValues = z.infer<ReturnType<typeof courseSchema>>;

export const BASICS_FIELDS = ['title', 'subjectId', 'shortDescription'] as const;

export function emptyCourseValues(): CourseValues {
  return {
    title: '',
    subjectId: '',
    shortDescription: '',
    fullDescription: '',
    learningOutcomes: [{ value: '' }],
    targetStream: 'PHYSICAL_SCIENCE',
    targetExamYear: '',
    medium: 'SINHALA',
    ppqDisplayMode: 'BOTH',
  };
}

export function courseValues(course: TutorCourseDto): CourseValues {
  return {
    title: course.title,
    subjectId: String(course.subject.id),
    shortDescription: course.shortDescription ?? '',
    fullDescription: course.fullDescription ?? '',
    learningOutcomes: course.learningOutcomes.map((value) => ({ value })),
    targetStream: course.targetStream,
    targetExamYear: course.targetExamYear === null ? '' : String(course.targetExamYear),
    medium: course.medium,
    ppqDisplayMode: course.ppqDisplayMode,
  };
}

/** Form values -> API body. Empty texts become null; blank outcomes are dropped. */
export function courseBody(values: CourseValues): CreateCourseDto {
  return {
    title: values.title.trim(),
    subjectId: Number(values.subjectId),
    shortDescription: values.shortDescription.trim() || null,
    fullDescription: values.fullDescription.trim() || null,
    learningOutcomes: values.learningOutcomes
      .map((outcome) => outcome.value.trim())
      .filter((value) => value !== ''),
    targetStream: values.targetStream,
    targetExamYear: values.targetExamYear ? Number(values.targetExamYear) : null,
    medium: values.medium,
    ppqDisplayMode: values.ppqDisplayMode,
  };
}
