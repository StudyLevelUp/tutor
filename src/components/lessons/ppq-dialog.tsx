'use client';

import type { SyllabusUnitDto } from '@/api/catalog';
import type { TutorChapterDto } from '@/api/chapters';
import { ApiError } from '@/api/core';
import {
  type LessonPastPaperQuestionsDto,
  type TutorPastPaperQuestionDto,
  usePastPapersApi,
} from '@/api/past-papers';
import { queryKeys } from '@/api/query-keys';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { FieldMessage, Input, Select, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { SyllabusSubunitSelect } from '@/components/curriculum/syllabus-select';
import { formatClock } from '@/lib/clock';
import { FILE_RULES } from '@/lib/files';
import { useFileCheck } from '@/lib/use-file-message';

export const FIRST_PAPER_YEAR = 1980;
const MAX_QUESTION_NUMBER = 100;
const MAX_TEXT = 10_000;

interface Values {
  paperYear: string;
  questionNumber: string;
  questionText: string;
  tag: string;
  chapterId: string;
}
type Errors = Partial<Record<keyof Values | 'image' | 'form', string>>;

/** The question image: unchanged, replaced by a new file, or removed. */
type ImageChange =
  { kind: 'keep' } | { kind: 'new'; file: File; preview: string } | { kind: 'remove' };

function QuestionForm({
  lessonId,
  question,
  chapters,
  syllabus,
  onDone,
}: {
  lessonId: string;
  question: TutorPastPaperQuestionDto | null;
  chapters: TutorChapterDto[];
  syllabus: SyllabusUnitDto[];
  onDone: () => void;
}) {
  const t = useTranslations('lessonEditor.ppq');
  const tc = useTranslations('common');
  const pastPapersApi = usePastPapersApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const currentYear = new Date().getFullYear();
  const [values, setValues] = useState<Values>({
    paperYear: question ? String(question.paperYear) : '',
    questionNumber: question ? String(question.questionNumber) : '',
    questionText: question?.questionText ?? '',
    tag: question?.syllabusSubunit ? String(question.syllabusSubunit.id) : '',
    chapterId: question?.chapter?.id ?? '',
  });
  const [image, setImage] = useState<ImageChange>({ kind: 'keep' });
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);
  const set = (name: keyof Values) => (value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
  };

  const imageUrl =
    image.kind === 'new'
      ? image.preview
      : image.kind === 'keep'
        ? (question?.imageUrl ?? null)
        : null;

  const validate = (): Errors => {
    const next: Errors = {};
    const year = Number(values.paperYear);
    if (!/^\d{4}$/.test(values.paperYear) || year < FIRST_PAPER_YEAR || year > currentYear) {
      next.paperYear = t('yearRange', { min: FIRST_PAPER_YEAR, max: currentYear });
    }
    const number = Number(values.questionNumber);
    if (!/^\d{1,3}$/.test(values.questionNumber) || number < 1 || number > MAX_QUESTION_NUMBER) {
      next.questionNumber = t('numberRange', { max: MAX_QUESTION_NUMBER });
    }
    if (values.questionText.trim().length > MAX_TEXT) {
      next.questionText = t('textTooLong', { max: MAX_TEXT });
    }
    if (!values.questionText.trim() && !imageUrl) next.questionText = t('textOrImage');
    return next;
  };

  /** Field errors from the API, under the matching fields. */
  const showApiError = (error: unknown) => {
    if (error instanceof ApiError) {
      const fields = error.fieldErrors();
      const map: Errors = {};
      if (fields.paperYear) map.paperYear = fields.paperYear.join(' ');
      if (fields.questionNumber) map.questionNumber = fields.questionNumber.join(' ');
      if (fields.questionText) map.questionText = fields.questionText.join(' ');
      if (fields.chapterId || error.code === 'CHAPTER_ALREADY_LINKED') {
        map.chapterId = errorMessage(error);
      }
      if (error.code === 'PAST_PAPER_QUESTION_EXISTS') map.questionNumber = errorMessage(error);
      if (Object.keys(map).length) {
        setErrors(map);
        return;
      }
    }
    setErrors({ form: errorMessage(error) });
  };

  const submit = async () => {
    const problems = validate();
    setErrors(problems);
    if (Object.keys(problems).length) return;
    const text = values.questionText.trim();
    const fields = {
      paperYear: Number(values.paperYear),
      questionNumber: Number(values.questionNumber),
      syllabusSubunitId: values.tag ? Number(values.tag) : null,
      chapterId: values.chapterId || null,
    };
    setSaving(true);
    try {
      let result: LessonPastPaperQuestionsDto;
      if (!question) {
        result =
          image.kind === 'new'
            ? await pastPapersApi.create(
                lessonId,
                {
                  paperYear: fields.paperYear,
                  questionNumber: fields.questionNumber,
                  questionText: text || undefined,
                  syllabusSubunitId: fields.syllabusSubunitId ?? undefined,
                  chapterId: fields.chapterId ?? undefined,
                },
                image.file,
              )
            : await pastPapersApi.create(lessonId, {
                paperYear: fields.paperYear,
                questionNumber: fields.questionNumber,
                questionText: text,
                ...(fields.syllabusSubunitId
                  ? { syllabusSubunitId: fields.syllabusSubunitId }
                  : {}),
                ...(fields.chapterId ? { chapterId: fields.chapterId } : {}),
              });
      } else {
        // A new image first, the text next, removing the old image last: the
        // question must always keep text or an image.
        if (image.kind === 'new') {
          await pastPapersApi.uploadImage(question.id, image.file);
        }
        result = await pastPapersApi.update(question.id, {
          ...fields,
          questionText: text || null,
        });
        if (image.kind === 'remove' && question.imageUrl) {
          result = await pastPapersApi.removeImage(question.id);
        }
      }
      queryClient.setQueryData(queryKeys.pastPaperQuestions(lessonId), result);
      void queryClient.invalidateQueries({ queryKey: queryKeys.lesson(lessonId) });
      // Chapter rows show whether a question links to them.
      void queryClient.invalidateQueries({ queryKey: queryKeys.allChapters });
      toast.success(question ? t('updated') : t('added'));
      onDone();
    } catch (error) {
      showApiError(error);
      // A replaced image may already be stored: show the current state.
      void queryClient.invalidateQueries({ queryKey: queryKeys.pastPaperQuestions(lessonId) });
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
      setErrors((current) => ({ ...current, image: undefined, questionText: undefined }));
    };
    reader.readAsDataURL(file);
  };

  const takenBy = (chapter: TutorChapterDto) =>
    chapter.pastPaperQuestionId !== null &&
    chapter.pastPaperQuestionId !== undefined &&
    chapter.pastPaperQuestionId !== question?.id;

  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <FormAlert message={errors.form ?? null} />
      <div className="grid grid-cols-2 gap-3">
        <FormField id="ppq-year" label={t('paperYear')} error={errors.paperYear}>
          {(field) => (
            <Input
              {...field}
              autoFocus
              value={values.paperYear}
              inputMode="numeric"
              maxLength={4}
              placeholder={String(currentYear - 1)}
              onChange={(event) => {
                set('paperYear')(event.target.value);
              }}
            />
          )}
        </FormField>
        <FormField id="ppq-number" label={t('questionNumber')} error={errors.questionNumber}>
          {(field) => (
            <Input
              {...field}
              value={values.questionNumber}
              inputMode="numeric"
              maxLength={3}
              onChange={(event) => {
                set('questionNumber')(event.target.value);
              }}
            />
          )}
        </FormField>
      </div>
      <FormField
        id="ppq-text"
        label={t('questionText')}
        hint={t('questionTextHint')}
        error={errors.questionText}
      >
        {(field) => (
          <Textarea
            {...field}
            rows={4}
            value={values.questionText}
            onChange={(event) => {
              set('questionText')(event.target.value);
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
              alt={t('imageAlt')}
              className="max-h-48 w-full rounded-control border border-border object-contain sm:w-60"
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => input.current?.click()}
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
            onClick={() => input.current?.click()}
          >
            <ImagePlus aria-hidden="true" className="size-4" />
            {t('imageAdd')}
          </Button>
        )}
        {errors.image ? <FieldMessage tone="error">{errors.image}</FieldMessage> : null}
        <FieldMessage>{t('imageHint')}</FieldMessage>
        <input
          ref={input}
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

      {syllabus.length ? (
        <FormField id="ppq-topic" label={t('topic')} optional={tc('optional')}>
          {(field) => (
            <SyllabusSubunitSelect
              {...field}
              syllabus={syllabus}
              value={values.tag}
              onChange={set('tag')}
            />
          )}
        </FormField>
      ) : null}
      <FormField
        id="ppq-chapter"
        label={t('chapter')}
        optional={tc('optional')}
        hint={chapters.length ? t('chapterHint') : t('chapterNone')}
        error={errors.chapterId}
      >
        {(field) => (
          <Select
            {...field}
            value={values.chapterId}
            disabled={chapters.length === 0}
            onChange={(event) => {
              set('chapterId')(event.target.value);
            }}
          >
            <option value="">{t('noChapter')}</option>
            {chapters.map((chapter) => (
              <option key={chapter.id} value={chapter.id} disabled={takenBy(chapter)}>
                {`${formatClock(chapter.startSeconds)} · ${chapter.title}${
                  takenBy(chapter) ? ` (${t('chapterTaken')})` : ''
                }`}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={saving}>
          {question ? tc('save') : t('add')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Add or edit a past-paper question (T-PPQ-02, T-PPQ-03). */
export function PpqDialog({
  open,
  onOpenChange,
  lessonId,
  question,
  chapters,
  syllabus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lessonId: string;
  question: TutorPastPaperQuestionDto | null;
  chapters: TutorChapterDto[];
  syllabus: SyllabusUnitDto[];
}) {
  const t = useTranslations('lessonEditor.ppq');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{question ? t('editTitle') : t('addTitle')}</DialogTitle>
          <DialogDescription>{t('dialogHint')}</DialogDescription>
        </DialogHeader>
        {open ? (
          <QuestionForm
            key={question?.id ?? 'new'}
            lessonId={lessonId}
            question={question}
            chapters={chapters}
            syllabus={syllabus}
            onDone={() => {
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
