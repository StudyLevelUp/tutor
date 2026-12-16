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
import { Button } from '@/ui/components/button';
import { Checkbox, Input, Select, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { SectionCard } from '@/components/common/section-card';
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

/** Lesson details (T-STR-03, 06, 07, T-PPQ-01): title, description, visibility, free preview, display mode. */
export function LessonDetails({ lesson }: { lesson: TutorLessonDto }) {
  const t = useTranslations('lessonEditor.details');
  const tm = useTranslations('courseEditor.ppq.modes');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const lessonsApi = useLessonsApi();
  const course = useEditedCourse();
  const rules = useEditRules();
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
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: valuesOf(lesson) });
  const { errors, isSubmitting, isDirty, dirtyFields } = form.formState;
  const visibility = useWatch({ control: form.control, name: 'visibility' });
  const description = useWatch({ control: form.control, name: 'description' });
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
      storeLesson(next);
      form.reset(valuesOf(next));
      toast.success(t('saved'));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  const textLocked = !rules.canEdit;
  const structureLocked = !rules.canRestructure;

  return (
    <SectionCard id="lesson-details-title" title={t('title')}>
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <FormAlert message={formError} />
        <FormField id="lesson-title" label={t('lessonTitle')} error={errors.title?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('title')}
              maxLength={MAX_TITLE}
              disabled={textLocked}
            />
          )}
        </FormField>
        <FormField
          id="lesson-description"
          label={t('description')}
          optional={tc('optional')}
          hint={t('descriptionHint', { count: description.length, max: MAX_DESCRIPTION })}
          error={errors.description?.message}
        >
          {(field) => (
            <Textarea {...field} {...form.register('description')} rows={4} disabled={textLocked} />
          )}
        </FormField>

        <fieldset className="flex flex-col gap-2" disabled={structureLocked}>
          <legend className="mb-1 font-medium">{t('visibility')}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {(['DRAFT', 'READY'] as const).map((option) => (
              <label
                key={option}
                className={cn(
                  'flex cursor-pointer flex-col gap-1 rounded-control border p-4 transition-colors has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  visibility === option
                    ? 'border-primary bg-primary-soft/60'
                    : 'border-border hover:bg-surface-muted',
                )}
              >
                <span className="flex items-center gap-2 font-medium">
                  <input
                    type="radio"
                    value={option}
                    className="size-4 accent-primary"
                    {...form.register('visibility')}
                  />
                  {t(`visibilityOptions.${option}`)}
                </span>
                <span className="text-sm text-text-muted">{t(`visibilityHints.${option}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="flex items-start gap-3 has-[:disabled]:opacity-70">
          <Checkbox
            {...form.register('isFreePreview')}
            disabled={structureLocked}
            className="mt-0.5"
          />
          <span className="flex flex-col gap-0.5">
            <span className="font-medium">{t('freePreview')}</span>
            <span className="text-sm text-text-muted">{t('freePreviewHint')}</span>
          </span>
        </label>

        <FormField
          id="lesson-ppq-mode"
          label={t('ppqMode')}
          hint={t('ppqModeHint')}
          className="sm:max-w-md"
        >
          {(field) => (
            <Select {...field} {...form.register('ppqDisplayMode')} disabled={structureLocked}>
              <option value={INHERIT}>
                {t('ppqInherit', { mode: tm(course.ppqDisplayMode) })}
              </option>
              {PPQ_MODES.map((mode) => (
                <option key={mode} value={mode}>
                  {tm(mode)}
                </option>
              ))}
            </Select>
          )}
        </FormField>

        {textLocked ? null : (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
              {t('save')}
            </Button>
            <p role="status" className="text-sm text-text-muted">
              {isDirty ? t('unsaved') : t('allSaved')}
            </p>
          </div>
        )}
      </form>
    </SectionCard>
  );
}
