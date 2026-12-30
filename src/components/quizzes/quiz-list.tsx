'use client';

import { type CurriculumDto, useCurriculum } from '@/api/curriculum';
import { queryKeys } from '@/api/query-keys';
import { type TutorQuizSummaryDto, useQuizzes, useQuizzesApi } from '@/api/quizzes';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, Input, Label, RadioOption, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Section, StatusDot } from '@/components/common/section';
import { useEditedCourse, useEditRules } from '@/components/courses/editor/course-frame';
import { EditNotice } from '@/components/curriculum/edit-notice';
import { QUIZ_LIMITS } from '@/lib/quiz-rules';
import { routes } from '@/lib/routes';

/** "Published" or "Draft" for a quiz (only published quizzes are shown to students). */
export function QuizStatusBadge({
  status,
  className,
}: {
  status: TutorQuizSummaryDto['status'];
  className?: string;
}) {
  const t = useTranslations('quizzes.status');
  return (
    <StatusDot tone={status === 'PUBLISHED' ? 'success' : 'ink'} className={className}>
      {t(status)}
    </StatusDot>
  );
}

/** Lesson titles by id, for practice quizzes. */
function lessonTitles(curriculum: CurriculumDto | undefined): Map<string, string> {
  const titles = new Map<string, string>();
  for (const unit of curriculum?.units ?? []) {
    for (const subunit of unit.subunits) {
      for (const lesson of subunit.lessons) titles.set(lesson.id, lesson.title);
    }
  }
  return titles;
}

function QuizRow({
  courseId,
  quiz,
  lessonTitle,
  isNext,
}: {
  courseId: string;
  quiz: TutorQuizSummaryDto;
  lessonTitle: string | null;
  /** The quiz to finish next: marked in yellow. */
  isNext: boolean;
}) {
  const t = useTranslations('quizzes');
  const href = routes.quiz(courseId, quiz.id);
  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4',
        isNext && 'bg-highlight',
      )}
    >
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <Link
          href={href}
          className="text-ui font-semibold break-words underline-offset-4 hover:underline"
        >
          {quiz.title}
        </Link>
        <span className={cn('text-sm', !isNext && 'text-text-muted')}>
          {[
            quiz.isRequired ? t('required') : null,
            lessonTitle ? t('onLesson', { title: lessonTitle }) : null,
            t('summary', {
              questions: quiz.questionCount,
              passMark: quiz.passMarkPercent,
              attempts: quiz.attemptCount,
            }),
          ]
            .filter(Boolean)
            .join('. ')}
        </span>
      </div>
      <QuizStatusBadge status={quiz.status} className="w-24 max-sm:flex-1" />
      <Button asChild variant={isNext ? 'primary' : 'outline'} className="min-w-24">
        <Link href={href} aria-label={`${t(isNext ? 'finish' : 'edit')}: ${quiz.title}`}>
          {t(isNext ? 'finish' : 'edit')}
        </Link>
      </Button>
    </li>
  );
}

type Kind = 'course' | 'practice';

function CreateQuizForm({
  courseId,
  curriculum,
  hasRequired,
  initialKind,
  onDone,
}: {
  courseId: string;
  curriculum: CurriculumDto | undefined;
  hasRequired: boolean;
  initialKind: Kind;
  onDone: () => void;
}) {
  const t = useTranslations('quizzes.create');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [kind, setKind] = useState<Kind>(initialKind);
  const [title, setTitle] = useState('');
  const [lessonId, setLessonId] = useState('');
  const [required, setRequired] = useState(!hasRequired);
  const [errors, setErrors] = useState<{ title?: string; lesson?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const lessonCount = lessonTitles(curriculum).size;

  const submit = async () => {
    const next: typeof errors = {};
    const trimmed = title.trim();
    if (!trimmed) next.title = t('titleRequired');
    else if (trimmed.length > QUIZ_LIMITS.titleMax) {
      next.title = t('titleTooLong', { max: QUIZ_LIMITS.titleMax });
    }
    if (kind === 'practice' && !lessonId) next.lesson = t('lessonRequired');
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      const quiz =
        kind === 'course'
          ? await quizzesApi.create({ courseId }, { title: trimmed, isRequired: required })
          : await quizzesApi.create({ lessonId }, { title: trimmed });
      queryClient.setQueryData(queryKeys.quiz(quiz.id), quiz);
      void queryClient.invalidateQueries({ queryKey: queryKeys.quizzes(courseId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.readiness(courseId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.course(courseId) });
      toast.success(t('created'));
      onDone();
      router.push(routes.quiz(courseId, quiz.id));
    } catch (error) {
      setErrors({ form: errorMessage(error) });
      setSaving(false);
    }
  };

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
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-medium">{t('kind')}</legend>
        {(['course', 'practice'] as const).map((value) => (
          <RadioOption
            key={value}
            name="quiz-kind"
            value={value}
            label={t(`kinds.${value}`)}
            hint={
              value === 'practice' && lessonCount === 0 ? t('noLessons') : t(`kindHints.${value}`)
            }
            checked={kind === value}
            disabled={value === 'practice' && lessonCount === 0}
            onChange={() => {
              setKind(value);
            }}
            className={cn(
              'rounded-control border p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              kind === value ? 'border-text ring-1 ring-text' : 'border-border-strong',
            )}
          />
        ))}
      </fieldset>
      {kind === 'practice' ? (
        <FormField id="quiz-lesson" label={t('lesson')} error={errors.lesson}>
          {(field) => (
            <Select
              {...field}
              value={lessonId}
              onChange={(event) => {
                setLessonId(event.target.value);
                setErrors((current) => ({ ...current, lesson: undefined }));
              }}
            >
              <option value="">{t('chooseLesson')}</option>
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
      ) : null}
      <FormField id="quiz-title" label={t('title')} error={errors.title}>
        {(field) => (
          <Input
            {...field}
            autoFocus
            value={title}
            maxLength={QUIZ_LIMITS.titleMax}
            placeholder={kind === 'course' ? t('titlePlaceholder') : t('practicePlaceholder')}
            onChange={(event) => {
              setTitle(event.target.value);
              setErrors((current) => ({ ...current, title: undefined }));
            }}
          />
        )}
      </FormField>
      {kind === 'course' ? (
        <div className="flex gap-3">
          <Checkbox
            id="quiz-required"
            checked={required}
            onChange={(event) => {
              setRequired(event.target.checked);
            }}
            aria-describedby="quiz-required-hint"
          />
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="quiz-required">{t('required')}</Label>
            <p id="quiz-required-hint" className="text-sm text-text-muted">
              {t('requiredHint')}
            </p>
          </div>
        </div>
      ) : null}
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={saving}>
          {t('submit')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Quizzes of a course (T-QZ-01, T-QZ-02, T-QZ-10). */
export function QuizList() {
  const t = useTranslations('quizzes');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const rules = useEditRules();
  const quizzes = useQuizzes(course.id);
  const curriculum = useCurriculum(course.id);
  /** The kind of quiz being added; null while the dialog is closed. */
  const [creating, setCreating] = useState<Kind | null>(null);

  if (quizzes.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-3">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-24 rounded-card" />
      </div>
    );
  }
  if (quizzes.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void quizzes.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const titles = lessonTitles(curriculum.data);
  const courseQuizzes = quizzes.data.filter((quiz) => !quiz.lessonId);
  const practice = quizzes.data.filter((quiz) => quiz.lessonId);
  // The required quiz first: the course can't be submitted without it.
  const drafts = rules.canEdit ? quizzes.data.filter((quiz) => quiz.status === 'DRAFT') : [];
  const nextId = (
    drafts.find((quiz) => quiz.isRequired) ??
    drafts.find((quiz) => !quiz.lessonId) ??
    drafts[0]
  )?.id;
  const hasRequired = courseQuizzes.some((quiz) => quiz.isRequired);
  const requiredPublished = courseQuizzes.some(
    (quiz) => quiz.isRequired && quiz.status === 'PUBLISHED',
  );
  const addButton = rules.canRestructure ? (
    <Button
      variant="outline"
      onClick={() => {
        setCreating('course');
      }}
    >
      <Plus aria-hidden="true" className="size-4" />
      {t('add')}
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-7">
      <EditNotice />
      {quizzes.data.length > 0 ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <p className="max-w-xl text-ui text-text-muted">{t('intro')}</p>
          {addButton}
        </div>
      ) : null}

      {quizzes.data.length === 0 ? (
        <Section id="quiz-kinds" title={t('emptyTitle')} description={t('emptyText')}>
          <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
            {(['course', 'practice'] as const).map((kind) => {
              const isNext = kind === 'course' && rules.canRestructure;
              const noLessons = kind === 'practice' && titles.size === 0;
              return (
                <li
                  key={kind}
                  className={cn(
                    'flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6',
                    isNext && 'bg-highlight',
                  )}
                >
                  <div className="flex max-w-2xl min-w-0 flex-col gap-0.5">
                    <h3 className="text-ui font-semibold">{t(`create.kinds.${kind}`)}</h3>
                    <p className={cn('text-sm', !isNext && 'text-text-muted')}>
                      {noLessons ? t('create.noLessons') : t(`create.kindHints.${kind}`)}
                    </p>
                  </div>
                  {rules.canRestructure ? (
                    <Button
                      variant={isNext ? 'primary' : 'outline'}
                      fullWidth="mobile"
                      disabled={noLessons}
                      aria-label={`${t('create.submit')}: ${t(`create.kinds.${kind}`)}`}
                      onClick={() => {
                        setCreating(kind);
                      }}
                    >
                      {t('create.submit')}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Section>
      ) : (
        <>
          {!requiredPublished && courseQuizzes.length > 0 ? (
            <p
              role="status"
              className="flex gap-3 rounded-card border border-border bg-surface px-5 py-3.5 text-ui"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
              <span>{hasRequired ? t('requiredNotPublished') : t('noRequired')}</span>
            </p>
          ) : null}
          <Section id="course-quizzes" title={t('courseQuizzes')}>
            {courseQuizzes.length === 0 ? (
              <EmptyState
                title={t('noCourseQuizzes')}
                description={t('emptyText')}
                action={
                  rules.canRestructure ? (
                    <Button
                      onClick={() => {
                        setCreating('course');
                      }}
                    >
                      {t('create.submit')}
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {courseQuizzes.map((quiz) => (
                  <QuizRow
                    key={quiz.id}
                    courseId={course.id}
                    quiz={quiz}
                    lessonTitle={null}
                    isNext={quiz.id === nextId}
                  />
                ))}
              </ul>
            )}
          </Section>
          <Section id="practice-quizzes" title={t('practiceQuizzes')}>
            {practice.length === 0 ? (
              <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
                {t('noPractice')} {t('practiceHint')}
              </p>
            ) : (
              <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
                {practice.map((quiz) => (
                  <QuizRow
                    key={quiz.id}
                    courseId={course.id}
                    quiz={quiz}
                    lessonTitle={titles.get(quiz.lessonId ?? '') ?? null}
                    isNext={quiz.id === nextId}
                  />
                ))}
              </ul>
            )}
          </Section>
        </>
      )}

      <Dialog
        open={creating !== null}
        onOpenChange={(open) => {
          if (!open) setCreating(null);
        }}
      >
        <DialogContent closeLabel={tc('close')} className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('create.heading')}</DialogTitle>
            <DialogDescription>{t('create.hint')}</DialogDescription>
          </DialogHeader>
          {creating ? (
            <CreateQuizForm
              courseId={course.id}
              curriculum={curriculum.data}
              hasRequired={hasRequired}
              initialKind={creating}
              onDone={() => {
                setCreating(null);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
