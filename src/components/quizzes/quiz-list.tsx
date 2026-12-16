'use client';

import { type CurriculumDto, useCurriculum } from '@/api/curriculum';
import { queryKeys } from '@/api/query-keys';
import { type TutorQuizSummaryDto, useQuizzes, useQuizzesApi } from '@/api/quizzes';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link, useRouter } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, Input, Label, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronRight, ListChecks, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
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
    <Badge tone={status === 'PUBLISHED' ? 'success' : 'neutral'} className={className}>
      {t(status)}
    </Badge>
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
}: {
  courseId: string;
  quiz: TutorQuizSummaryDto;
  lessonTitle: string | null;
}) {
  const t = useTranslations('quizzes');
  return (
    <li>
      <Link
        href={routes.quiz(courseId, quiz.id)}
        className="group flex items-center gap-3 rounded-card border border-border bg-surface p-4 shadow-soft transition-colors hover:border-primary/60"
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="flex flex-wrap items-center gap-2">
            <QuizStatusBadge status={quiz.status} />
            {quiz.isRequired ? <Badge tone="primary">{t('required')}</Badge> : null}
          </span>
          <span className="font-semibold break-words group-hover:text-primary-hover">
            {quiz.title}
          </span>
          {lessonTitle ? (
            <span className="text-sm text-text-muted">{t('onLesson', { title: lessonTitle })}</span>
          ) : null}
          <span className="text-sm text-text-muted">
            {t('summary', {
              questions: quiz.questionCount,
              passMark: quiz.passMarkPercent,
              attempts: quiz.attemptCount,
            })}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
      </Link>
    </li>
  );
}

type Kind = 'course' | 'practice';

function CreateQuizForm({
  courseId,
  curriculum,
  hasRequired,
  onDone,
}: {
  courseId: string;
  curriculum: CurriculumDto | undefined;
  hasRequired: boolean;
  onDone: () => void;
}) {
  const t = useTranslations('quizzes.create');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const [kind, setKind] = useState<Kind>('course');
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
          <label
            key={value}
            className={cn(
              'flex cursor-pointer gap-3 rounded-control border-2 p-3 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
              kind === value ? 'border-primary bg-primary-soft' : 'border-border',
              value === 'practice' && lessonCount === 0 && 'cursor-not-allowed opacity-60',
            )}
          >
            <input
              type="radio"
              name="quiz-kind"
              value={value}
              checked={kind === value}
              disabled={value === 'practice' && lessonCount === 0}
              onChange={() => {
                setKind(value);
              }}
              className="mt-1 size-4 accent-primary"
            />
            <span className="flex flex-col">
              <span className="font-medium">{t(`kinds.${value}`)}</span>
              <span className="text-sm text-text-muted">
                {value === 'practice' && lessonCount === 0
                  ? t('noLessons')
                  : t(`kindHints.${value}`)}
              </span>
            </span>
          </label>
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
        <Button type="submit" loading={saving}>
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
  const [creating, setCreating] = useState(false);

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
  const hasRequired = courseQuizzes.some((quiz) => quiz.isRequired);
  const requiredPublished = courseQuizzes.some(
    (quiz) => quiz.isRequired && quiz.status === 'PUBLISHED',
  );
  const addButton = rules.canRestructure ? (
    <Button
      onClick={() => {
        setCreating(true);
      }}
    >
      <Plus aria-hidden="true" className="size-5" />
      {t('add')}
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-6">
      <EditNotice />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-text-muted">{t('intro')}</p>
        {quizzes.data.length > 0 ? addButton : null}
      </div>

      {quizzes.data.length === 0 ? (
        <EmptyState title={t('emptyTitle')} description={t('emptyText')} action={addButton} />
      ) : (
        <>
          {!requiredPublished ? (
            <p
              role="status"
              className="flex gap-2 rounded-card border border-warning/40 bg-warning-soft/60 px-4 py-3"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
              <span>{hasRequired ? t('requiredNotPublished') : t('noRequired')}</span>
            </p>
          ) : null}
          <section aria-labelledby="course-quizzes" className="flex flex-col gap-3">
            <h2 id="course-quizzes" className="flex items-center gap-2 text-lg font-semibold">
              <ListChecks aria-hidden="true" className="size-5 text-primary" />
              {t('courseQuizzes')}
            </h2>
            {courseQuizzes.length === 0 ? (
              <p className="text-text-muted">{t('noCourseQuizzes')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {courseQuizzes.map((quiz) => (
                  <QuizRow key={quiz.id} courseId={course.id} quiz={quiz} lessonTitle={null} />
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="practice-quizzes" className="flex flex-col gap-3">
            <h2 id="practice-quizzes" className="text-lg font-semibold">
              {t('practiceQuizzes')}
            </h2>
            <p className="text-sm text-text-muted">{t('practiceHint')}</p>
            {practice.length === 0 ? (
              <p className="text-text-muted">{t('noPractice')}</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {practice.map((quiz) => (
                  <QuizRow
                    key={quiz.id}
                    courseId={course.id}
                    quiz={quiz}
                    lessonTitle={titles.get(quiz.lessonId ?? '') ?? null}
                  />
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent closeLabel={tc('close')} className="sm:max-w-lg">
          <DialogTitle className="pr-10">{t('create.heading')}</DialogTitle>
          <DialogDescription className="text-text-muted">{t('create.hint')}</DialogDescription>
          {creating ? (
            <CreateQuizForm
              courseId={course.id}
              curriculum={curriculum.data}
              hasRequired={hasRequired}
              onDone={() => {
                setCreating(false);
              }}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
