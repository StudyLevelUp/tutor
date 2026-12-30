'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type TutorLessonDto,
  type UpdateLessonDto,
  useLessonsApi,
  useStoreLesson,
} from '@/api/lessons';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Checkbox, Input, RadioOption, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { AsideGroup } from '@/components/common/focus-frame';
import { useEditRules, useEditedCourse } from '@/components/courses/editor/course-frame';
import { PPQ_MODES } from '@/components/courses/course-form';
import { useLeaveWarning } from '@/lib/use-leave-warning';

const MAX_TITLE = 200;
const MAX_DESCRIPTION = 10_000;
/** The select value for "use the course setting". */
const INHERIT = 'COURSE';
type ModeValue = typeof INHERIT | NonNullable<TutorLessonDto['ppqDisplayMode']>;

function valuesOf(lesson: TutorLessonDto): {
  title: string;
  description: string;
  visibility: TutorLessonDto['visibility'];
  isFreePreview: boolean;
  ppqDisplayMode: ModeValue;
} {
  return {
    title: lesson.title,
    description: lesson.description ?? '',
    visibility: lesson.visibility,
    isFreePreview: lesson.isFreePreview,
    ppqDisplayMode: lesson.ppqDisplayMode ?? INHERIT,
  };
}

type Values = ReturnType<typeof valuesOf>;
/** The save button sits in the top bar, outside the form element. */
export const LESSON_FORM_ID = 'lesson-form';

/** The lesson's own fields: title, description, visibility, free preview, display mode. */
export function useLessonForm(lesson: TutorLessonDto) {
  const t = useTranslations('lessonEditor.details');
  const ta = useTranslations('auth');
  const lessonsApi = useLessonsApi();
  const course = useEditedCourse();
  const storeLesson = useStoreLesson(course.id);
  const errorMessage = useErrorMessage();
  const [formError, setFormError] = useState<string | null>(null);

  const schema = z.object({
    title: z.string().trim().min(1, ta('validation.required')).max(MAX_TITLE),
    description: z
      .string()
      .trim()
      .max(MAX_DESCRIPTION, t('tooLong', { max: MAX_DESCRIPTION })),
    visibility: z.enum(['DRAFT', 'READY']),
    isFreePreview: z.boolean(),
    ppqDisplayMode: z.enum([INHERIT, ...PPQ_MODES]),
  });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    values: valuesOf(lesson),
    // A background refresh must not undo what the tutor is typing.
    resetOptions: { keepDirtyValues: true },
  });
  const { isSubmitting, isDirty, dirtyFields } = form.formState;
  useLeaveWarning(isDirty);

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    // Only what changed: on a published course the API refuses structural
    // fields (visibility, free preview, display mode) even when unchanged.
    const body: UpdateLessonDto = {
      ...(dirtyFields.title ? { title: values.title } : {}),
      ...(dirtyFields.description ? { description: values.description || null } : {}),
      ...(dirtyFields.visibility ? { visibility: values.visibility } : {}),
      ...(dirtyFields.isFreePreview ? { isFreePreview: values.isFreePreview } : {}),
      ...(dirtyFields.ppqDisplayMode
        ? {
            ppqDisplayMode: values.ppqDisplayMode === INHERIT ? null : values.ppqDisplayMode,
          }
        : {}),
    };
    try {
      const next = await lessonsApi.update(lesson.id, body);
      form.reset(valuesOf(next));
      storeLesson(next);
      toast.success(t('saved'));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return { form, formError, onSubmit, isSubmitting, isDirty };
}

type LessonForm = ReturnType<typeof useLessonForm>;

/** Title and description, at the top of the content (T-STR-03). */
export function LessonText({ form, formError, onSubmit }: LessonForm) {
  const t = useTranslations('lessonEditor.details');
  const tc = useTranslations('common');
  const rules = useEditRules();
  const { errors } = form.formState;
  const description = useWatch({ control: form.control, name: 'description' });
  return (
    <form
      id={LESSON_FORM_ID}
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="flex flex-col gap-4"
    >
      <FormAlert message={formError} />
      <FormField id="lesson-title" label={t('lessonTitle')} error={errors.title?.message}>
        {(field) => (
          <Input
            {...field}
            {...form.register('title')}
            maxLength={MAX_TITLE}
            disabled={!rules.canEdit}
            className="min-h-14 text-xl font-semibold tracking-[-0.02em] md:text-2xl"
          />
        )}
      </FormField>
      <FormField
        id="lesson-description"
        label={t('description')}
        optional={tc('optional')}
        hint={
          <span className="flex justify-between gap-4">
            <span>{t('descriptionHint')}</span>
            <span className="shrink-0 tabular-nums">
              {t('counter', { count: description.length, max: MAX_DESCRIPTION })}
            </span>
          </span>
        }
        error={errors.description?.message}
      >
        {(field) => (
          <Textarea
            {...field}
            {...form.register('description')}
            rows={4}
            disabled={!rules.canEdit}
          />
        )}
      </FormField>
    </form>
  );
}

/** Visibility, free preview and question display, in the left column (T-STR-06, 07, T-PPQ-01). */
export function LessonSettings({ form }: LessonForm) {
  const t = useTranslations('lessonEditor.details');
  const tm = useTranslations('courseEditor.ppq.modes');
  const th = useTranslations('courseEditor.ppq.modeHints');
  const course = useEditedCourse();
  const rules = useEditRules();
  const locked = !rules.canRestructure;
  return (
    <>
      <AsideGroup title={t('visibility')}>
        <fieldset className="flex flex-col gap-3" disabled={locked}>
          <legend className="sr-only">{t('visibility')}</legend>
          {(['DRAFT', 'READY'] as const).map((option) => (
            <RadioOption
              key={option}
              value={option}
              label={t(`visibilityOptions.${option}`)}
              hint={t(`visibilityHints.${option}`)}
              {...form.register('visibility')}
            />
          ))}
        </fieldset>
      </AsideGroup>
      <AsideGroup title={t('freePreview')}>
        <label className="flex cursor-pointer items-start gap-3 text-sm has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70">
          <Checkbox {...form.register('isFreePreview')} disabled={locked} />
          <span>{t('freePreviewHint')}</span>
        </label>
      </AsideGroup>
      <AsideGroup title={t('ppqMode')}>
        <fieldset className="flex flex-col gap-3" disabled={locked}>
          <legend className="sr-only">{t('ppqModeHint')}</legend>
          <RadioOption
            value={INHERIT}
            label={t('ppqInherit')}
            hint={tm(course.ppqDisplayMode)}
            {...form.register('ppqDisplayMode')}
          />
          {PPQ_MODES.map((mode) => (
            <RadioOption
              key={mode}
              value={mode}
              label={tm(mode)}
              hint={th(mode)}
              {...form.register('ppqDisplayMode')}
            />
          ))}
        </fieldset>
      </AsideGroup>
    </>
  );
}
