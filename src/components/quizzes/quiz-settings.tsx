'use client';

import { ApiError } from '@/api/core';
import { type TutorQuizDto, type UpdateQuizDto, useQuizzesApi, useStoreQuiz } from '@/api/quizzes';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { Checkbox, Input, Label, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { SectionCard } from '@/components/common/section-card';
import type { EditRules } from '@/lib/edit-rules';
import { QUIZ_LIMITS, minutesOf } from '@/lib/quiz-rules';
import { useLeaveWarning } from '@/lib/use-leave-warning';

interface Values {
  title: string;
  instructions: string;
  passMark: string;
  isRequired: boolean;
  shuffleQuestions: boolean;
  shuffleOptions: boolean;
  timed: boolean;
  minutes: string;
}
type Errors = Partial<Record<'title' | 'instructions' | 'passMark' | 'minutes' | 'form', string>>;

function valuesOf(quiz: TutorQuizDto): Values {
  return {
    title: quiz.title,
    instructions: quiz.instructions ?? '',
    passMark: String(quiz.passMarkPercent),
    isRequired: quiz.isRequired,
    shuffleQuestions: quiz.shuffleQuestions,
    shuffleOptions: quiz.shuffleOptions,
    timed: quiz.timeLimitSeconds !== null,
    minutes: minutesOf(quiz.timeLimitSeconds) || '30',
  };
}

function Toggle({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  hint: ReactNode;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex gap-3">
      <Checkbox
        id={id}
        checked={checked}
        disabled={disabled}
        aria-describedby={`${id}-hint`}
        onChange={(event) => {
          onChange(event.target.checked);
        }}
      />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id}>{label}</Label>
        <p id={`${id}-hint`} className="text-sm text-text-muted">
          {hint}
        </p>
      </div>
    </div>
  );
}

/**
 * Quiz settings (T-QZ-02, T-QZ-09): title and instructions are text edits;
 * pass mark, required, shuffling and the time limit are structural, so a
 * published course locks them.
 */
export function QuizSettings({
  courseId,
  quiz,
  rules,
}: {
  courseId: string;
  quiz: TutorQuizDto;
  rules: EditRules;
}) {
  const t = useTranslations('quizBuilder.settings');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const store = useStoreQuiz(courseId);
  const errorMessage = useErrorMessage();
  const [saved, setSaved] = useState<Values>(() => valuesOf(quiz));
  const [values, setValues] = useState<Values>(saved);
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const isPractice = Boolean(quiz.lessonId);
  const lockText = !rules.canEdit;
  const lockStructure = !rules.canRestructure;

  const set = <K extends keyof Values>(name: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name === 'timed' ? 'minutes' : name]: undefined }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const title = values.title.trim();
    if (!title) next.title = t('titleRequired');
    else if (title.length > QUIZ_LIMITS.titleMax) {
      next.title = t('tooLong', { max: QUIZ_LIMITS.titleMax });
    }
    if (values.instructions.trim().length > QUIZ_LIMITS.instructionsMax) {
      next.instructions = t('tooLong', { max: QUIZ_LIMITS.instructionsMax });
    }
    const passMark = Number(values.passMark);
    if (!/^\d{1,3}$/.test(values.passMark) || passMark < 1 || passMark > 100) {
      next.passMark = t('passMarkRange');
    }
    if (values.timed) {
      const minutes = Number(values.minutes);
      if (
        !/^\d{1,3}$/.test(values.minutes) ||
        minutes < QUIZ_LIMITS.timeLimitMinMinutes ||
        minutes > QUIZ_LIMITS.timeLimitMaxMinutes
      ) {
        next.minutes = t('minutesRange', {
          min: QUIZ_LIMITS.timeLimitMinMinutes,
          max: QUIZ_LIMITS.timeLimitMaxMinutes,
        });
      }
    }
    return next;
  };

  /** Only what changed: a text-only change stays allowed on a published course. */
  const changes = (): UpdateQuizDto => {
    const body: UpdateQuizDto = {};
    if (values.title.trim() !== saved.title.trim()) body.title = values.title.trim();
    if (values.instructions.trim() !== saved.instructions.trim()) {
      body.instructions = values.instructions.trim() || null;
    }
    if (values.passMark !== saved.passMark) body.passMarkPercent = Number(values.passMark);
    if (values.isRequired !== saved.isRequired) body.isRequired = values.isRequired;
    if (values.shuffleQuestions !== saved.shuffleQuestions) {
      body.shuffleQuestions = values.shuffleQuestions;
    }
    if (values.shuffleOptions !== saved.shuffleOptions) body.shuffleOptions = values.shuffleOptions;
    const seconds = values.timed ? Number(values.minutes) * 60 : null;
    const savedSeconds = saved.timed ? Number(saved.minutes) * 60 : null;
    if (seconds !== savedSeconds) body.timeLimitSeconds = seconds;
    return body;
  };

  const dirty = Object.keys(changes()).length > 0;
  useLeaveWarning(dirty);

  const submit = async () => {
    const problems = validate();
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const body = changes();
    if (!Object.keys(body).length) return;
    setSaving(true);
    try {
      const next = await quizzesApi.update(quiz.id, body);
      store(next);
      const fresh = valuesOf(next);
      setSaved(fresh);
      setValues(fresh);
      toast.success(t('saved'));
    } catch (error) {
      const fields = error instanceof ApiError ? error.fieldErrors() : {};
      const mapped: Errors = {};
      if (fields.title) mapped.title = fields.title.join(' ');
      if (fields.instructions) mapped.instructions = fields.instructions.join(' ');
      if (fields.passMarkPercent) mapped.passMark = fields.passMarkPercent.join(' ');
      if (fields.timeLimitSeconds) mapped.minutes = fields.timeLimitSeconds.join(' ');
      setErrors(Object.keys(mapped).length ? mapped : { form: errorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  return (
    <SectionCard id="quiz-settings-title" title={t('title')}>
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <FormAlert message={errors.form ?? null} />
        <FormField id="quiz-title-input" label={t('quizTitle')} error={errors.title}>
          {(field) => (
            <Input
              {...field}
              value={values.title}
              disabled={lockText}
              maxLength={QUIZ_LIMITS.titleMax}
              onChange={(event) => {
                set('title', event.target.value);
              }}
            />
          )}
        </FormField>
        <FormField
          id="quiz-instructions"
          label={t('instructions')}
          optional={tc('optional')}
          hint={t('instructionsHint')}
          error={errors.instructions}
        >
          {(field) => (
            <Textarea
              {...field}
              rows={3}
              value={values.instructions}
              disabled={lockText}
              onChange={(event) => {
                set('instructions', event.target.value);
              }}
            />
          )}
        </FormField>
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="quiz-pass-mark"
            label={t('passMark')}
            hint={t('passMarkHint', { default: QUIZ_LIMITS.passMarkDefault })}
            error={errors.passMark}
          >
            {(field) => (
              <div className="flex items-center gap-2">
                <Input
                  {...field}
                  value={values.passMark}
                  disabled={lockStructure}
                  inputMode="numeric"
                  maxLength={3}
                  className="w-24"
                  onChange={(event) => {
                    set('passMark', event.target.value);
                  }}
                />
                <span aria-hidden="true">%</span>
              </div>
            )}
          </FormField>
          <div className="flex flex-col gap-2">
            <Toggle
              id="quiz-timed"
              label={t('timeLimit')}
              hint={t('timeLimitHint')}
              checked={values.timed}
              disabled={lockStructure}
              onChange={(checked) => {
                set('timed', checked);
              }}
            />
            {values.timed ? (
              <FormField id="quiz-minutes" label={t('minutes')} error={errors.minutes}>
                {(field) => (
                  <Input
                    {...field}
                    value={values.minutes}
                    disabled={lockStructure}
                    inputMode="numeric"
                    maxLength={3}
                    className="w-24"
                    onChange={(event) => {
                      set('minutes', event.target.value);
                    }}
                  />
                )}
              </FormField>
            ) : null}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {isPractice ? (
            <p className="text-sm text-text-muted">{t('practiceNotRequired')}</p>
          ) : (
            <Toggle
              id="quiz-required-toggle"
              label={t('required')}
              hint={t('requiredHint')}
              checked={values.isRequired}
              disabled={lockStructure}
              onChange={(checked) => {
                set('isRequired', checked);
              }}
            />
          )}
          <Toggle
            id="quiz-shuffle-questions"
            label={t('shuffleQuestions')}
            hint={t('shuffleQuestionsHint')}
            checked={values.shuffleQuestions}
            disabled={lockStructure}
            onChange={(checked) => {
              set('shuffleQuestions', checked);
            }}
          />
          <Toggle
            id="quiz-shuffle-options"
            label={t('shuffleOptions')}
            hint={t('shuffleOptionsHint')}
            checked={values.shuffleOptions}
            disabled={lockStructure}
            onChange={(checked) => {
              set('shuffleOptions', checked);
            }}
          />
        </div>
        {rules.canEdit ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {dirty ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => {
                  setValues(saved);
                  setErrors({});
                }}
              >
                {t('discard')}
              </Button>
            ) : null}
            <Button type="submit" loading={saving} disabled={!dirty}>
              {tc('save')}
            </Button>
          </div>
        ) : null}
      </form>
    </SectionCard>
  );
}
