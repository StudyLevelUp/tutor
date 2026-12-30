'use client';

import { type SubjectDto, useSubjects } from '@/api/catalog';
import { FormField } from '@/shared/components/form-field';
import { subjectName } from '@/shared/lib/format';
import { Button } from '@/ui/components/button';
import { Input, Label, Select, Textarea } from '@/ui/components/form-controls';
import { cn } from '@/ui/lib/utils';
import { Plus, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useFieldArray, useWatch, type UseFormReturn } from 'react-hook-form';
import { COURSE_LIMITS, MEDIUMS, STREAMS, type CourseValues } from './course-form';

function Counter({ length, max }: { length: number; max: number }) {
  const t = useTranslations('courses.form');
  return (
    <span className={cn('shrink-0 tabular-nums', length > max ? 'text-danger' : 'text-text-muted')}>
      {t('counter', { count: length, max })}
    </span>
  );
}

/** The hint under a long text field, with how much is written at the right. */
function HintWithCounter({ hint, length, max }: { hint?: string; length: number; max: number }) {
  return (
    <span className="flex justify-between gap-4">
      <span>{hint}</span>
      <Counter length={length} max={max} />
    </span>
  );
}

/** Step 1 of Create course, and the top of the editor: title, subject, short description. */
export function BasicsFields({
  form,
  disabled = false,
  savedSubject,
  withAudience = false,
}: {
  form: UseFormReturn<CourseValues>;
  disabled?: boolean;
  /** The course's subject, shown until the list loads so the select keeps its value. */
  savedSubject?: SubjectDto;
  /** Also stream, exam year and language (the editor shows them here). */
  withAudience?: boolean;
}) {
  const t = useTranslations('courses.form');
  const locale = useLocale();
  const subjects = useSubjects();
  const { errors } = form.formState;
  const short = useWatch({ control: form.control, name: 'shortDescription' });
  return (
    <>
      <FormField id="title" label={t('title')} hint={t('titleHint')} error={errors.title?.message}>
        {(field) => (
          <Input
            {...field}
            {...form.register('title')}
            maxLength={COURSE_LIMITS.title}
            disabled={disabled}
          />
        )}
      </FormField>
      <div className={cn('grid gap-4', withAudience && 'sm:grid-cols-2')}>
        <FormField id="subjectId" label={t('subject')} error={errors.subjectId?.message}>
          {(field) => (
            <Select {...field} {...form.register('subjectId')} disabled={disabled}>
              <option value="">{t('subjectPlaceholder')}</option>
              {(subjects.data ?? (savedSubject ? [savedSubject] : [])).map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subjectName(subject, locale)}
                </option>
              ))}
            </Select>
          )}
        </FormField>
        {withAudience ? <AudienceFields form={form} disabled={disabled} /> : null}
      </div>
      <FormField
        id="shortDescription"
        label={t('shortDescription')}
        hint={
          <HintWithCounter
            hint={t('shortDescriptionHint')}
            length={short.length}
            max={COURSE_LIMITS.shortDescription}
          />
        }
        error={errors.shortDescription?.message}
      >
        {(field) => (
          <Textarea
            {...field}
            {...form.register('shortDescription')}
            rows={2}
            disabled={disabled}
          />
        )}
      </FormField>
    </>
  );
}

/** Who the course is for: stream, exam year and language. */
function AudienceFields({
  form,
  disabled,
}: {
  form: UseFormReturn<CourseValues>;
  disabled: boolean;
}) {
  const t = useTranslations('courses.form');
  const ts = useTranslations('stream');
  const tm = useTranslations('medium');
  const { errors } = form.formState;
  return (
    <>
      <FormField id="targetStream" label={t('stream')}>
        {(field) => (
          <Select {...field} {...form.register('targetStream')} disabled={disabled}>
            {STREAMS.map((stream) => (
              <option key={stream} value={stream}>
                {ts(stream)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        id="targetExamYear"
        label={t('examYear')}
        hint={t('examYearHint')}
        error={errors.targetExamYear?.message}
      >
        {(field) => (
          <Input
            {...field}
            {...form.register('targetExamYear')}
            inputMode="numeric"
            maxLength={4}
            disabled={disabled}
          />
        )}
      </FormField>
      <FormField id="medium" label={t('medium')}>
        {(field) => (
          <Select {...field} {...form.register('medium')} disabled={disabled}>
            {MEDIUMS.map((medium) => (
              <option key={medium} value={medium}>
                {tm(medium)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
    </>
  );
}

/** Step 2: full description, learning outcomes, audience and language. */
export function DetailsFields({
  form,
  disabled = false,
  withAudience = true,
}: {
  form: UseFormReturn<CourseValues>;
  disabled?: boolean;
  withAudience?: boolean;
}) {
  const t = useTranslations('courses.form');
  const { errors } = form.formState;
  const outcomes = useFieldArray({ control: form.control, name: 'learningOutcomes' });
  const full = useWatch({ control: form.control, name: 'fullDescription' });

  return (
    <>
      <FormField
        id="fullDescription"
        label={t('fullDescription')}
        hint={
          <HintWithCounter
            hint={t('fullDescriptionHint')}
            length={full.length}
            max={COURSE_LIMITS.fullDescription}
          />
        }
        error={errors.fullDescription?.message}
      >
        {(field) => (
          <Textarea {...field} {...form.register('fullDescription')} rows={8} disabled={disabled} />
        )}
      </FormField>

      <fieldset className="flex flex-col gap-3" disabled={disabled}>
        <legend className="mb-1 font-medium">{t('outcomes')}</legend>
        <p className="text-sm text-text-muted">{t('outcomesHint')}</p>
        <ol className="flex flex-col gap-2">
          {outcomes.fields.map((outcome, index) => {
            const error = errors.learningOutcomes?.[index]?.value?.message;
            return (
              <li key={outcome.id} className="flex items-start gap-2">
                <div className="flex flex-1 flex-col gap-1">
                  <Input
                    aria-label={t('outcomeLabel', { number: index + 1 })}
                    aria-invalid={error ? true : undefined}
                    maxLength={COURSE_LIMITS.outcome}
                    {...form.register(`learningOutcomes.${index}.value`)}
                  />
                  {error ? <p className="text-sm text-danger">{error}</p> : null}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('outcomeRemove', { number: index + 1 })}
                  onClick={() => {
                    outcomes.remove(index);
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </li>
            );
          })}
        </ol>
        {outcomes.fields.length < COURSE_LIMITS.outcomes ? (
          <Button
            type="button"
            variant="outline"
            className="self-start"
            onClick={() => {
              outcomes.append({ value: '' });
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t('outcomeAdd')}
          </Button>
        ) : null}
      </fieldset>

      {withAudience ? (
        <div className="flex flex-col gap-3">
          <Label asChild>
            <span>{t('audience')}</span>
          </Label>
          <div className="grid gap-4 sm:grid-cols-3">
            <AudienceFields form={form} disabled={disabled} />
          </div>
        </div>
      ) : null}
    </>
  );
}
