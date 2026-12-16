'use client';

import { ApiError } from '@/api/core';
import type { CurriculumDto } from '@/api/curriculum';
import {
  type TutorQuizDto,
  type TutorQuizQuestionDto,
  useQuizzesApi,
  useRefreshQuiz,
} from '@/api/quizzes';
import { OPTION_LETTERS } from '@/shared/components/quiz-options';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { FieldMessage, Input, Select, Textarea } from '@/ui/components/form-controls';
import { Sheet, SheetContent, SheetTitle } from '@/ui/components/sheet';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { ImagePlus, Lock, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { FILE_RULES } from '@/lib/files';
import { QUIZ_LIMITS } from '@/lib/quiz-rules';
import { useFileCheck } from '@/lib/use-file-message';

interface OptionValue {
  /** Set for options the question already has. */
  id?: string;
  /** Stable key for React while options are added and removed. */
  key: string;
  text: string;
}

interface Values {
  questionText: string;
  explanation: string;
  reviewLessonId: string;
  options: OptionValue[];
  correctKey: string;
}

type Errors = Partial<
  Record<'questionText' | 'explanation' | 'options' | 'image' | 'form', string>
> & {
  optionText?: Record<string, string>;
};

type ImageChange =
  { kind: 'keep' } | { kind: 'new'; file: File; preview: string } | { kind: 'remove' };

let nextKey = 0;
const newKey = () => `new-${String((nextKey += 1))}`;

function initialValues(question: TutorQuizQuestionDto | null): Values {
  if (!question) {
    const options = [
      { key: newKey(), text: '' },
      { key: newKey(), text: '' },
      { key: newKey(), text: '' },
      { key: newKey(), text: '' },
    ];
    return {
      questionText: '',
      explanation: '',
      reviewLessonId: '',
      options,
      correctKey: options[0]?.key ?? '',
    };
  }
  const options = [...question.options]
    .sort((a, b) => a.position - b.position)
    .map((option) => ({ id: option.id, key: option.id, text: option.optionText ?? '' }));
  return {
    questionText: question.questionText ?? '',
    explanation: question.explanation ?? '',
    reviewLessonId: question.reviewLesson?.id ?? '',
    options,
    correctKey: question.options.find((option) => option.isCorrect)?.id ?? '',
  };
}

function QuestionForm({
  courseId,
  quiz,
  question,
  number,
  curriculum,
  canRestructure,
  onDone,
}: {
  courseId: string;
  quiz: TutorQuizDto;
  question: TutorQuizQuestionDto | null;
  number: number;
  curriculum: CurriculumDto | undefined;
  canRestructure: boolean;
  onDone: () => void;
}) {
  const t = useTranslations('quizBuilder.editor');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const refreshQuiz = useRefreshQuiz(courseId);
  const imageInput = useRef<HTMLInputElement>(null);
  const [initial] = useState(() => initialValues(question));
  const [values, setValues] = useState<Values>(initial);
  const [image, setImage] = useState<ImageChange>({ kind: 'keep' });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  // Answered questions keep their options (count, order, correct answer);
  // so does a published course, where that is a structural change.
  const answered = (question?.answerCount ?? 0) > 0;
  const shapeLocked = answered || !canRestructure;

  const imageUrl =
    image.kind === 'new'
      ? image.preview
      : image.kind === 'keep'
        ? (question?.imageUrl ?? null)
        : null;

  const setOptionText = (key: string, text: string) => {
    setValues((current) => ({
      ...current,
      options: current.options.map((option) => (option.key === key ? { ...option, text } : option)),
    }));
    setErrors((current) => ({
      ...current,
      optionText: Object.fromEntries(
        Object.entries(current.optionText ?? {}).filter(([name]) => name !== key),
      ),
      options: undefined,
    }));
  };

  const validate = (): Errors => {
    const next: Errors = {};
    const text = values.questionText.trim();
    if (!text) next.questionText = t('questionRequired');
    else if (text.length > QUIZ_LIMITS.questionMax) {
      next.questionText = t('tooLong', { max: QUIZ_LIMITS.questionMax });
    }
    if (values.explanation.trim().length > QUIZ_LIMITS.explanationMax) {
      next.explanation = t('tooLong', { max: QUIZ_LIMITS.explanationMax });
    }
    const optionText: Record<string, string> = {};
    for (const option of values.options) {
      const value = option.text.trim();
      if (!value) optionText[option.key] = t('optionRequired');
      else if (value.length > QUIZ_LIMITS.optionMax) {
        optionText[option.key] = t('tooLong', { max: QUIZ_LIMITS.optionMax });
      }
    }
    if (Object.keys(optionText).length) next.optionText = optionText;
    if (!values.options.some((option) => option.key === values.correctKey)) {
      next.options = t('correctRequired');
    }
    return next;
  };

  const showApiError = (error: unknown) => {
    if (error instanceof ApiError) {
      const fields = error.fieldErrors();
      const mapped: Errors = {};
      if (fields.questionText) mapped.questionText = fields.questionText.join(' ');
      if (fields.explanation) mapped.explanation = fields.explanation.join(' ');
      if (fields.options || error.code === 'QUIZ_QUESTION_LOCKED') {
        mapped.options = fields.options ? fields.options.join(' ') : errorMessage(error);
      }
      if (fields.reviewLessonId) mapped.form = fields.reviewLessonId.join(' ');
      if (Object.keys(mapped).length) {
        setErrors(mapped);
        return;
      }
    }
    setErrors({ form: errorMessage(error) });
  };

  const optionsBody = () =>
    values.options.map((option) => ({
      ...(option.id ? { id: option.id } : {}),
      optionText: option.text.trim(),
      isCorrect: option.key === values.correctKey,
    }));

  const shapeOf = (state: Values) =>
    JSON.stringify([
      state.correctKey,
      state.options.map((option) => [option.key, option.text.trim()]),
    ]);
  const optionsChanged = () => shapeOf(values) !== shapeOf(initial);

  const submit = async () => {
    const problems = validate();
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const questionText = values.questionText.trim();
    const explanation = values.explanation.trim() || null;
    const reviewLessonId = values.reviewLessonId || null;
    setSaving(true);
    try {
      if (!question) {
        const created = await quizzesApi.addQuestion(quiz.id, {
          questionText,
          explanation,
          reviewLessonId,
          options: optionsBody(),
        });
        if (image.kind === 'new') {
          try {
            await quizzesApi.uploadQuestionImage(created.id, image.file);
          } catch (error) {
            // The question is saved; only the picture is missing.
            toast.error(t('imageFailed', { message: errorMessage(error) }));
          }
        }
      } else {
        if (image.kind === 'new') {
          await quizzesApi.uploadQuestionImage(question.id, image.file);
        }
        const body = {
          ...(questionText !== initial.questionText.trim() ? { questionText } : {}),
          ...(explanation !== (initial.explanation.trim() || null) ? { explanation } : {}),
          ...(reviewLessonId !== (initial.reviewLessonId || null) ? { reviewLessonId } : {}),
          ...(optionsChanged() ? { options: optionsBody() } : {}),
        };
        if (Object.keys(body).length) {
          await quizzesApi.updateQuestion(question.id, body);
        }
        if (image.kind === 'remove' && question.imageUrl) {
          await quizzesApi.removeQuestionImage(question.id);
        }
      }
      await refreshQuiz(quiz.id);
      toast.success(question ? t('saved') : t('added'));
      onDone();
    } catch (error) {
      showApiError(error);
      // A replaced image may already be stored: show what the quiz has now.
      void refreshQuiz(quiz.id).catch(() => undefined);
    } finally {
      setSaving(false);
    }
  };

  const pickImage = (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile(file, 'image');
    if (problem) {
      setErrors((current) => ({ ...current, image: problem }));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      setImage({ kind: 'new', file, preview: reader.result });
      setErrors((current) => ({ ...current, image: undefined }));
    };
    reader.readAsDataURL(file);
  };

  const removeOption = (key: string) => {
    setValues((current) => {
      const options = current.options.filter((option) => option.key !== key);
      return {
        ...current,
        options,
        correctKey: current.correctKey === key ? '' : current.correctKey,
      };
    });
  };

  return (
    <form
      noValidate
      className="flex flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex flex-1 flex-col gap-5 p-5 pt-0">
        <FormAlert message={errors.form ?? null} />
        {answered ? (
          <p className="flex gap-2 rounded-control bg-surface-muted px-4 py-3 text-sm">
            <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-text-muted" />
            <span>{t('answeredNote', { count: question?.answerCount ?? 0 })}</span>
          </p>
        ) : !canRestructure && question ? (
          <p className="flex gap-2 rounded-control bg-surface-muted px-4 py-3 text-sm">
            <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-text-muted" />
            <span>{t('publishedNote')}</span>
          </p>
        ) : null}

        <FormField
          id="question-text"
          label={t('questionText')}
          hint={t('questionTextHint')}
          error={errors.questionText}
        >
          {(field) => (
            <Textarea
              {...field}
              autoFocus
              rows={4}
              value={values.questionText}
              onChange={(event) => {
                setValues((current) => ({ ...current, questionText: event.target.value }));
                setErrors((current) => ({ ...current, questionText: undefined }));
              }}
            />
          )}
        </FormField>

        <div className="flex flex-col gap-2">
          <p className="font-medium">
            {t('image')} <span className="font-normal text-text-muted">({tc('optional')})</span>
          </p>
          {imageUrl ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
              {/* eslint-disable-next-line @next/next/no-img-element -- signed URL or a local preview */}
              <img
                src={imageUrl}
                alt={t('imageAlt', { number })}
                className="max-h-48 w-full rounded-control border border-border object-contain sm:w-56"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => imageInput.current?.click()}
                >
                  <ImagePlus aria-hidden="true" className="size-4" />
                  {t('imageReplace')}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setImage(question?.imageUrl ? { kind: 'remove' } : { kind: 'keep' });
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  {t('imageRemove')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => imageInput.current?.click()}
            >
              <ImagePlus aria-hidden="true" className="size-4" />
              {t('imageAdd')}
            </Button>
          )}
          {errors.image ? <FieldMessage tone="error">{errors.image}</FieldMessage> : null}
          <FieldMessage>{t('imageHint')}</FieldMessage>
          <input
            ref={imageInput}
            type="file"
            accept={FILE_RULES.image.accept}
            className="sr-only"
            tabIndex={-1}
            aria-label={t('imageAdd')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              pickImage(file);
            }}
          />
        </div>

        <fieldset className="flex flex-col gap-3" aria-describedby="options-hint">
          <legend className="mb-1 font-medium">{t('options')}</legend>
          <p id="options-hint" className="-mt-1 text-sm text-text-muted">
            {t('optionsHint', { min: QUIZ_LIMITS.minOptions, max: QUIZ_LIMITS.maxOptions })}
          </p>
          {values.options.map((option, index) => {
            const letter = OPTION_LETTERS[index] ?? String(index + 1);
            const correct = values.correctKey === option.key;
            const error = errors.optionText?.[option.key];
            const inputId = `option-${option.key}`;
            return (
              <div key={option.key} className="flex flex-col gap-1">
                <div
                  className={cn(
                    'flex items-center gap-2 rounded-control border-2 p-2 pl-3',
                    correct ? 'border-success bg-success-soft/50' : 'border-border',
                  )}
                >
                  <label className="flex shrink-0 cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={correct}
                      disabled={shapeLocked}
                      onChange={() => {
                        setValues((current) => ({ ...current, correctKey: option.key }));
                        setErrors((current) => ({ ...current, options: undefined }));
                      }}
                      className="size-5 accent-success"
                      aria-label={t('markCorrect', { letter })}
                    />
                    <span aria-hidden="true" className="w-4 font-semibold">
                      {letter}
                    </span>
                  </label>
                  <Input
                    id={inputId}
                    value={option.text}
                    maxLength={QUIZ_LIMITS.optionMax}
                    aria-label={t('optionText', { letter })}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? `${inputId}-error` : undefined}
                    className="flex-1"
                    onChange={(event) => {
                      setOptionText(option.key, event.target.value);
                    }}
                  />
                  {!shapeLocked && values.options.length > QUIZ_LIMITS.minOptions ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t('removeOption', { letter })}
                      onClick={() => {
                        removeOption(option.key);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  ) : null}
                </div>
                {correct ? (
                  <p className="pl-3 text-sm font-medium text-success">{t('correctAnswer')}</p>
                ) : null}
                {error ? (
                  <FieldMessage id={`${inputId}-error`} tone="error">
                    {error}
                  </FieldMessage>
                ) : null}
              </div>
            );
          })}
          {errors.options ? <FieldMessage tone="error">{errors.options}</FieldMessage> : null}
          {!shapeLocked && values.options.length < QUIZ_LIMITS.maxOptions ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => {
                setValues((current) => ({
                  ...current,
                  options: [...current.options, { key: newKey(), text: '' }],
                }));
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t('addOption')}
            </Button>
          ) : null}
        </fieldset>

        <FormField
          id="question-explanation"
          label={t('explanation')}
          optional={tc('optional')}
          hint={t('explanationHint')}
          error={errors.explanation}
        >
          {(field) => (
            <Textarea
              {...field}
              rows={3}
              value={values.explanation}
              onChange={(event) => {
                setValues((current) => ({ ...current, explanation: event.target.value }));
                setErrors((current) => ({ ...current, explanation: undefined }));
              }}
            />
          )}
        </FormField>

        <FormField
          id="question-lesson"
          label={t('reviewLesson')}
          optional={tc('optional')}
          hint={t('reviewLessonHint')}
        >
          {(field) => (
            <Select
              {...field}
              value={values.reviewLessonId}
              onChange={(event) => {
                setValues((current) => ({ ...current, reviewLessonId: event.target.value }));
              }}
            >
              <option value="">{t('noLesson')}</option>
              {curriculum?.units.map((unit) =>
                unit.subunits.map((subunit) => (
                  <optgroup key={subunit.id} label={`${unit.title} › ${subunit.title}`}>
                    {subunit.lessons.map((lesson) => (
                      <option key={lesson.id} value={lesson.id}>
                        {lesson.title}
                      </option>
                    ))}
                  </optgroup>
                )),
              )}
            </Select>
          )}
        </FormField>
      </div>

      <div className="sticky bottom-0 flex justify-end gap-2 border-t border-border bg-surface px-5 py-3">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={saving}>
          {question ? tc('save') : t('add')}
        </Button>
      </div>
    </form>
  );
}

/**
 * Add or edit one question (T-QZ-03, T-QZ-04, T-QZ-08): a side panel on
 * desktop, full screen on phones.
 */
export function QuestionEditor({
  courseId,
  open,
  onOpenChange,
  quiz,
  question,
  curriculum,
  canRestructure,
}: {
  courseId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quiz: TutorQuizDto;
  question: TutorQuizQuestionDto | null;
  curriculum: CurriculumDto | undefined;
  canRestructure: boolean;
}) {
  const t = useTranslations('quizBuilder.editor');
  const tc = useTranslations('common');
  const number = question
    ? quiz.questions.findIndex((item) => item.id === question.id) + 1
    : quiz.questions.length + 1;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" closeLabel={tc('close')}>
        <div className="flex flex-col gap-1 p-5 pr-16">
          <SheetTitle className="text-xl font-semibold">
            {question ? t('editTitle', { number }) : t('addTitle')}
          </SheetTitle>
          <p className="text-sm text-text-muted">{quiz.title}</p>
        </div>
        {open ? (
          <QuestionForm
            key={question?.id ?? 'new'}
            courseId={courseId}
            quiz={quiz}
            question={question}
            number={number}
            curriculum={curriculum}
            canRestructure={canRestructure}
            onDone={() => {
              onOpenChange(false);
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
