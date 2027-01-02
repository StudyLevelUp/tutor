'use client';

import { ApiError } from '@/api/core';
import type { TutorVideoQuestionDto, VideoQuestionInputDto } from '@/api/video-questions';
import { formatClock, parseClock } from '@/lib/clock';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { FieldMessage, Input, Textarea } from '@/ui/components/form-controls';
import { Plus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type RefObject } from 'react';

/** The same limits as the API. */
const LIMITS = { question: 1000, answer: 300, explanation: 1000, minAnswers: 2, maxAnswers: 5 };

interface AnswerValue {
  /** Set for answers the question already has. */
  id?: string;
  key: string;
  text: string;
}

type Errors = Partial<Record<'time' | 'question' | 'answers' | 'explanation' | 'form', string>> & {
  /** Keys of answers without text. */
  empty?: string[];
};

let nextKey = 0;
const emptyAnswer = (): AnswerValue => ({ key: `new-${String((nextKey += 1))}`, text: '' });

/** Time, question, 2 to 5 answers with one right, and why it is right. */
export function VideoQuestionForm({
  question,
  startSeconds,
  durationSeconds,
  videoRef,
  onSubmit,
  onClose,
}: {
  /** null for a new question. */
  question: TutorVideoQuestionDto | null;
  startSeconds: number;
  durationSeconds: number;
  videoRef: RefObject<HTMLVideoElement | null>;
  /** Throws when it could not be saved. */
  onSubmit: (body: VideoQuestionInputDto) => Promise<void>;
  onClose: () => void;
}) {
  const t = useTranslations('lessonEditor.videoQuestions');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const [time, setTime] = useState(formatClock(startSeconds));
  const [text, setText] = useState(question?.questionText ?? '');
  const [explanation, setExplanation] = useState(question?.explanation ?? '');
  const [answers, setAnswers] = useState<AnswerValue[]>(() =>
    question
      ? question.options.map(({ id, optionText }) => ({ id, key: id, text: optionText }))
      : [emptyAnswer(), emptyAnswer(), emptyAnswer(), emptyAnswer()],
  );
  const [rightKey, setRightKey] = useState(
    question?.options.find((option) => option.isCorrect)?.id ?? '',
  );
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const seconds = parseClock(time);
    const empty = answers.filter((answer) => !answer.text.trim()).map((answer) => answer.key);
    const next: Errors = {};
    if (seconds === null || seconds === 0) next.time = t('timeInvalid');
    else if (seconds >= durationSeconds) {
      next.time = t('timeTooLate', { length: formatClock(durationSeconds) });
    }
    if (!text.trim()) next.question = t('questionRequired');
    if (empty.length) {
      next.empty = empty;
      next.answers = t('answerRequired');
    } else if (!answers.some((answer) => answer.key === rightKey)) {
      next.answers = t('rightRequired');
    }
    setErrors(next);
    if (Object.keys(next).length || seconds === null) return;
    setSaving(true);
    try {
      await onSubmit({
        startSeconds: seconds,
        questionText: text.trim(),
        explanation: explanation.trim() || null,
        options: answers.map(({ id, key, text: answer }) => ({
          ...(id ? { id } : {}),
          optionText: answer.trim(),
          isCorrect: key === rightKey,
        })),
      });
    } catch (error) {
      const onTime =
        error instanceof ApiError &&
        (error.code === 'VIDEO_QUESTION_TIME_TAKEN' || error.fieldErrors().startSeconds);
      setErrors({ [onTime ? 'time' : 'form']: errorMessage(error) });
      setSaving(false);
    }
  };

  const edited = (change: () => void, ...fields: (keyof Errors)[]) => {
    change();
    setErrors((current) => ({
      ...current,
      ...Object.fromEntries(fields.map((field) => [field, undefined])),
    }));
  };

  return (
    <form
      noValidate
      aria-labelledby="video-question-form"
      className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 md:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <h3 id="video-question-form" className="text-[1.0625rem] font-semibold">
        {question ? t('editTitle') : t('newTitle')}
      </h3>
      <FormAlert message={errors.form ?? null} />

      <FormField id="video-question-time" label={t('time')} error={errors.time}>
        {(field) => (
          <div className="flex flex-wrap gap-2">
            <Input
              {...field}
              value={time}
              inputMode="numeric"
              placeholder="0:00"
              className="w-28 font-mono"
              onChange={(event) => {
                edited(() => {
                  setTime(event.target.value);
                }, 'time');
              }}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                const now = videoRef.current?.currentTime;
                if (now === undefined) return;
                edited(() => {
                  setTime(formatClock(now));
                }, 'time');
              }}
            >
              {t('useCurrentTime')}
            </Button>
          </div>
        )}
      </FormField>

      <FormField id="video-question-text" label={t('question')} error={errors.question}>
        {(field) => (
          <Textarea
            {...field}
            autoFocus
            rows={2}
            maxLength={LIMITS.question}
            value={text}
            onChange={(event) => {
              edited(() => {
                setText(event.target.value);
              }, 'question');
            }}
          />
        )}
      </FormField>

      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={errors.answers ? 'video-question-answers-error' : undefined}
      >
        <legend className="mb-1.5 text-sm font-medium">{t('answers')}</legend>
        {answers.map((answer, index) => {
          const number = index + 1;
          return (
            <div key={answer.key} className="flex items-center gap-1">
              <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
                <input
                  type="radio"
                  name="video-question-right"
                  className="ui-radio"
                  checked={answer.key === rightKey}
                  aria-label={t('markRight', { number })}
                  onChange={() => {
                    edited(() => {
                      setRightKey(answer.key);
                    }, 'answers');
                  }}
                />
              </label>
              <Input
                value={answer.text}
                maxLength={LIMITS.answer}
                aria-label={t('answer', { number })}
                aria-invalid={errors.empty?.includes(answer.key) ? true : undefined}
                className="min-w-0 flex-1"
                onChange={(event) => {
                  edited(
                    () => {
                      setAnswers((current) =>
                        current.map((item) =>
                          item.key === answer.key ? { ...item, text: event.target.value } : item,
                        ),
                      );
                    },
                    'answers',
                    'empty',
                  );
                }}
              />
              {answers.length > LIMITS.minAnswers ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('removeAnswer', { number })}
                  onClick={() => {
                    setAnswers((current) => current.filter((item) => item.key !== answer.key));
                  }}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              ) : null}
            </div>
          );
        })}
        {errors.answers ? (
          <FieldMessage id="video-question-answers-error" tone="error">
            {errors.answers}
          </FieldMessage>
        ) : null}
        {answers.length < LIMITS.maxAnswers ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => {
              setAnswers((current) => [...current, emptyAnswer()]);
            }}
          >
            <Plus aria-hidden="true" className="size-4" />
            {t('addAnswer')}
          </Button>
        ) : null}
      </fieldset>

      <FormField
        id="video-question-why"
        label={t('why')}
        optional={tc('optional')}
        error={errors.explanation}
      >
        {(field) => (
          <Textarea
            {...field}
            rows={2}
            maxLength={LIMITS.explanation}
            value={explanation}
            onChange={(event) => {
              setExplanation(event.target.value);
            }}
          />
        )}
      </FormField>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={saving}>
          {t('save')}
        </Button>
        <Button type="button" variant="ghost" disabled={saving} onClick={onClose}>
          {tc('cancel')}
        </Button>
      </div>
    </form>
  );
}
