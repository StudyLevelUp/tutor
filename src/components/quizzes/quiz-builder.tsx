'use client';

import { ApiError } from '@/api/core';
import { type CurriculumDto, findLesson, useCurriculum } from '@/api/curriculum';
import { queryKeys } from '@/api/query-keys';
import {
  type TutorQuizDto,
  type TutorQuizQuestionDto,
  type TutorQuizSummaryDto,
  useQuiz,
  useQuizzesApi,
  useRefreshQuiz,
  useStoreQuiz,
} from '@/api/quizzes';
import { useRunAction } from '@/lib/use-run-action';
import { OPTION_LETTERS } from '@/shared/components/quiz-options';
import { Link, useRouter } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileUp,
  Lock,
  MessageSquareText,
  MoreVertical,
  Pencil,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { NotFoundContent } from '@/components/common/not-found-content';
import { SectionCard } from '@/components/common/section-card';
import { SortableList } from '@/components/common/sortable-list';
import { useEditedCourse, useEditRules } from '@/components/courses/editor/course-frame';
import { EditNotice } from '@/components/curriculum/edit-notice';
import { quizProblems, type QuizProblem } from '@/lib/quiz-rules';
import { routes } from '@/lib/routes';
import { useDialogTarget } from '@/lib/use-dialog-target';
import { QuestionEditor } from './question-editor';
import { QuizImportDialog } from './quiz-import-dialog';
import { QuizStatusBadge } from './quiz-list';
import { QuizPreview } from './quiz-preview';
import { QuizSettings } from './quiz-settings';

const MAX_QUESTIONS = 200;

function useProblemText() {
  const t = useTranslations('quizBuilder.problems');
  return (problem: QuizProblem) =>
    problem.questionNumber
      ? t(problem.code, { number: problem.questionNumber })
      : t(problem.code, { number: 0 });
}

function QuestionCard({
  question,
  number,
  problems,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  question: TutorQuizQuestionDto;
  number: number;
  problems: QuizProblem[];
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('quizBuilder.questions');
  const problemText = useProblemText();
  const options = [...question.options].sort((a, b) => a.position - b.position);
  const name = t('questionName', { number });
  return (
    <article
      id={`question-${question.id}`}
      className={cn(
        // Rows inside the questions card, not cards of their own.
        'flex scroll-mt-24 gap-3 rounded-control px-3 py-4',
        problems.length
          ? 'bg-danger-soft/60 ring-1 ring-danger/40'
          : 'shadow-[0_1px_0_var(--color-border)]',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="text-sm font-semibold text-text-muted">{name}</h3>
        {question.questionText ? (
          <p className="line-clamp-4 font-medium break-words whitespace-pre-line">
            {question.questionText}
          </p>
        ) : null}
        {question.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          <img
            src={question.imageUrl}
            alt={t('imageOf', { name })}
            className="max-h-32 self-start rounded-control border border-border object-contain"
          />
        ) : null}
        <ol className="flex flex-col gap-1">
          {options.map((option, index) => (
            <li
              key={option.id}
              className={cn(
                'flex items-start gap-2 rounded-control px-2 py-1 text-sm',
                option.isCorrect && 'bg-success-soft/60',
              )}
            >
              <span aria-hidden="true" className="w-4 shrink-0 font-semibold">
                {OPTION_LETTERS[index] ?? index + 1}
              </span>
              <span className="min-w-0 flex-1 break-words">
                {option.optionText ?? <span className="text-text-muted">{t('emptyOption')}</span>}
              </span>
              {option.isCorrect ? (
                <span className="inline-flex shrink-0 items-center gap-1 font-medium text-success">
                  <Check aria-hidden="true" className="size-4" />
                  {t('correct')}
                </span>
              ) : null}
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center gap-1.5">
          {question.explanation ? (
            <Badge tone="neutral">
              <MessageSquareText aria-hidden="true" className="size-3.5" />
              {t('hasExplanation')}
            </Badge>
          ) : null}
          {question.reviewLesson ? (
            <Badge tone="neutral" className="max-w-full">
              <BookOpen aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">
                {t('reviewLesson', { title: question.reviewLesson.title })}
              </span>
            </Badge>
          ) : null}
          {question.answerCount > 0 ? (
            <Badge tone="primary">
              <Lock aria-hidden="true" className="size-3.5" />
              {t('answered', { count: question.answerCount })}
            </Badge>
          ) : null}
        </div>
        {problems.length ? (
          <ul className="flex flex-col gap-1 text-sm text-danger">
            {problems.map((problem) => (
              <li key={problem.code} className="flex gap-1.5">
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {problemText(problem)}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      {canEdit || canDelete ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('actions', { name })}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted"
          >
            <MoreVertical aria-hidden="true" className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canEdit ? (
              <DropdownMenuItem onSelect={onEdit}>
                <Pencil aria-hidden="true" />
                {t('edit')}
              </DropdownMenuItem>
            ) : null}
            {canDelete ? (
              <DropdownMenuItem onSelect={onDelete} className="text-danger">
                <Trash2 aria-hidden="true" />
                {t('delete')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </article>
  );
}

/** Publish state and what blocks publishing (T-QZ-07). */
function PublishPanel({
  quiz,
  problems,
  canRestructure,
  busy,
  onPublish,
  onUnpublish,
}: {
  quiz: TutorQuizDto;
  problems: QuizProblem[];
  canRestructure: boolean;
  busy: boolean;
  onPublish: () => void;
  onUnpublish: () => void;
}) {
  const t = useTranslations('quizBuilder.publish');
  const problemText = useProblemText();
  if (quiz.status === 'PUBLISHED') {
    return (
      <div
        role="status"
        className="flex flex-col gap-3 rounded-card border border-success/40 bg-success-soft/50 p-4 sm:flex-row sm:items-center"
      >
        <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 text-success" />
        <p className="flex-1">{t('publishedNote')}</p>
        {canRestructure ? (
          <Button variant="outline" loading={busy} onClick={onUnpublish}>
            <EyeOff aria-hidden="true" className="size-4" />
            {t('unpublish')}
          </Button>
        ) : null}
      </div>
    );
  }
  const general = problems.filter((problem) => !problem.questionNumber);
  const perQuestion = problems.length - general.length;
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col gap-3 rounded-card border p-4',
        problems.length ? 'border-warning/40 bg-warning-soft/50' : 'border-border bg-surface',
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-1 flex-col gap-1">
          <p className="font-semibold">{t('draftTitle')}</p>
          <p className="text-text-muted">{problems.length ? t('notReady') : t('ready')}</p>
        </div>
        {canRestructure ? (
          <Button loading={busy} disabled={problems.length > 0} onClick={onPublish}>
            <Send aria-hidden="true" className="size-4" />
            {t('publish')}
          </Button>
        ) : null}
      </div>
      {problems.length ? (
        <ul className="flex flex-col gap-1 text-sm">
          {general.map((problem) => (
            <li key={problem.code} className="flex gap-1.5">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
              {problemText(problem)}
            </li>
          ))}
          {perQuestion ? (
            <li className="flex gap-1.5">
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
              {t('questionProblems', { count: perQuestion })}
            </li>
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

function BuilderLoaded({
  quiz,
  curriculum,
}: {
  quiz: TutorQuizDto;
  curriculum: CurriculumDto | undefined;
}) {
  const t = useTranslations('quizBuilder');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const router = useRouter();
  const course = useEditedCourse();
  const rules = useEditRules();
  const run = useRunAction();
  const queryClient = useQueryClient();
  const store = useStoreQuiz(course.id);
  const refreshQuiz = useRefreshQuiz(course.id);
  const searchParams = useSearchParams();
  // "Edit" links from insights open the question straight away.
  const [editor, setEditor] = useState<{ question: TutorQuizQuestionDto | null } | null>(() => {
    const wanted = searchParams.get('question');
    const question = wanted ? quiz.questions.find((item) => item.id === wanted) : undefined;
    return question && rules.canEdit ? { question } : null;
  });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const {
    target: confirm,
    open: confirmOpen,
    show: setConfirm,
    close: closeConfirm,
    onOpenChange: onConfirmOpenChange,
  } = useDialogTarget<'unpublish' | 'delete'>();
  const [busy, setBusy] = useState(false);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<{ question: TutorQuizQuestionDto; number: number }>();

  const problems = quizProblems(quiz.questions);
  const problemsOf = (number: number) =>
    problems.filter((problem) => problem.questionNumber === number);
  const lesson = quiz.lessonId && curriculum ? findLesson(curriculum, quiz.lessonId) : null;
  const canAdd = rules.canRestructure && quiz.questions.length < MAX_QUESTIONS;

  const reorder = (ids: string[]) => {
    const key = queryKeys.quiz(quiz.id);
    const previous = queryClient.getQueryData<TutorQuizDto>(key);
    if (previous) {
      const byId = new Map(previous.questions.map((item) => [item.id, item]));
      queryClient.setQueryData(key, {
        ...previous,
        questions: ids
          .map((id) => byId.get(id))
          .filter((item): item is TutorQuizQuestionDto => item !== undefined),
      });
    }
    void run(async () => quizzesApi.reorderQuestions(quiz.id, ids)).then((next) => {
      if (next) store(next);
      else if (previous) queryClient.setQueryData(key, previous);
    });
  };

  const publish = async () => {
    setBusy(true);
    const next = await run(async () => quizzesApi.publish(quiz.id), t('publish.published'));
    setBusy(false);
    // A 409 means the quiz changed elsewhere: show what it has now.
    if (next) store(next);
    else void refreshQuiz(quiz.id).catch(() => undefined);
  };

  const unpublish = async () => {
    setBusy(true);
    const next = await run(async () => quizzesApi.unpublish(quiz.id), t('publish.unpublished'));
    setBusy(false);
    if (next) {
      store(next);
      closeConfirm();
    }
  };

  const removeQuiz = async () => {
    setBusy(true);
    const done = await run(async () => {
      await quizzesApi.remove(quiz.id);
      return true;
    }, t('deleted'));
    setBusy(false);
    if (done) {
      closeConfirm();
      queryClient.removeQueries({ queryKey: queryKeys.quiz(quiz.id) });
      queryClient.setQueryData<TutorQuizSummaryDto[]>(queryKeys.quizzes(course.id), (list) =>
        list?.filter((item) => item.id !== quiz.id),
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.quizzes(course.id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.readiness(course.id) });
      router.replace(routes.quizzes(course.id));
    }
  };

  const removeQuestion = async () => {
    if (!deleting) return;
    setBusy(true);
    const done = await run(async () => {
      await quizzesApi.removeQuestion(deleting.question.id);
      return true;
    }, t('questions.deleted'));
    if (done) {
      await refreshQuiz(quiz.id).catch(() => undefined);
      closeDelete();
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Link
          href={routes.quizzes(course.id)}
          className="inline-flex items-center gap-1 self-start text-text-muted underline-offset-4 hover:text-text hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {t('back')}
        </Link>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <QuizStatusBadge status={quiz.status} />
              {quiz.isRequired ? <Badge tone="primary">{t('required')}</Badge> : null}
              {quiz.lessonId ? <Badge tone="neutral">{t('practice')}</Badge> : null}
            </div>
            <h2 className="text-xl font-semibold break-words">{quiz.title}</h2>
            {lesson ? (
              <p className="text-sm text-text-muted">
                {t('onLesson')}{' '}
                <Link
                  href={routes.lesson(course.id, lesson.lesson.id)}
                  className="text-text underline underline-offset-4 hover:no-underline"
                >
                  {lesson.lesson.title}
                </Link>
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={quiz.questions.length === 0}
              onClick={() => {
                setPreviewOpen(true);
              }}
            >
              <Eye aria-hidden="true" className="size-4" />
              {t('previewButton')}
            </Button>
            {rules.canRestructure ? (
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label={t('moreActions')}
                  className="inline-flex size-11 items-center justify-center rounded-control border border-border bg-surface text-text-muted hover:bg-surface-muted"
                >
                  <MoreVertical aria-hidden="true" className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    className="text-danger"
                    onSelect={() => {
                      setConfirm('delete');
                    }}
                  >
                    <Trash2 aria-hidden="true" />
                    {t('delete')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
        </div>
      </div>

      <EditNotice />
      <PublishPanel
        quiz={quiz}
        problems={problems}
        canRestructure={rules.canRestructure}
        busy={busy && !confirmOpen}
        onPublish={() => void publish()}
        onUnpublish={() => {
          setConfirm('unpublish');
        }}
      />

      <QuizSettings key={quiz.id} courseId={course.id} quiz={quiz} rules={rules} />

      <SectionCard
        id="quiz-questions-title"
        title={t('questions.title', { count: quiz.questions.length })}
        description={
          quiz.status === 'PUBLISHED' ? t('questions.publishedHint') : t('questions.hint')
        }
        actions={
          canAdd ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  setImportOpen(true);
                }}
              >
                <FileUp aria-hidden="true" className="size-4" />
                {t('questions.import')}
              </Button>
              <Button
                onClick={() => {
                  setEditor({ question: null });
                }}
              >
                <Plus aria-hidden="true" className="size-5" />
                {t('questions.add')}
              </Button>
            </>
          ) : undefined
        }
      >
        {quiz.questions.length === 0 ? (
          <p className="text-text-muted">{t('questions.empty')}</p>
        ) : (
          <SortableList
            items={quiz.questions}
            label={t('questions.listLabel')}
            itemLabel={(question) =>
              t('questions.questionName', {
                number: quiz.questions.findIndex((item) => item.id === question.id) + 1,
              })
            }
            disabled={!rules.canRestructure}
            className="gap-2"
            onReorder={reorder}
            renderItem={(question) => {
              const number = quiz.questions.findIndex((item) => item.id === question.id) + 1;
              return (
                <QuestionCard
                  question={question}
                  number={number}
                  problems={problemsOf(number)}
                  canEdit={rules.canEdit}
                  canDelete={rules.canRestructure}
                  onEdit={() => {
                    setEditor({ question });
                  }}
                  onDelete={() => {
                    askDelete({ question, number });
                  }}
                />
              );
            }}
          />
        )}
        {quiz.questions.length >= MAX_QUESTIONS ? (
          <p className="text-sm text-text-muted">{t('questions.full', { max: MAX_QUESTIONS })}</p>
        ) : null}
      </SectionCard>

      <QuestionEditor
        courseId={course.id}
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
        quiz={quiz}
        question={editor?.question ?? null}
        curriculum={curriculum}
        canRestructure={rules.canRestructure}
      />
      <QuizImportDialog
        open={importOpen}
        onOpenChange={setImportOpen}
        courseId={course.id}
        quiz={quiz}
      />
      <QuizPreview
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        quizId={quiz.id}
        title={quiz.title}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('questions.deleteTitle', { number: deleting?.number ?? 0 })}
        description={
          deleting && deleting.question.answerCount > 0
            ? t('questions.deleteAnswered')
            : t('questions.deleteText')
        }
        confirmLabel={t('questions.delete')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void removeQuestion()}
      />
      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={onConfirmOpenChange}
        title={
          confirm === 'unpublish'
            ? t('publish.unpublishTitle')
            : t('deleteTitle', { title: quiz.title })
        }
        description={
          confirm === 'unpublish'
            ? quiz.isRequired
              ? t('publish.unpublishRequired')
              : t('publish.unpublishText')
            : quiz.attemptCount > 0
              ? t('deleteHasAttempts')
              : t('deleteText')
        }
        confirmLabel={confirm === 'unpublish' ? t('publish.unpublish') : t('delete')}
        cancelLabel={tc('cancel')}
        tone={confirm === 'unpublish' ? 'primary' : 'danger'}
        loading={busy}
        onConfirm={() => void (confirm === 'unpublish' ? unpublish() : removeQuiz())}
      />
    </div>
  );
}

/** The quiz builder (T-QZ-01..10). */
export function QuizBuilder({ quizId }: { quizId: string }) {
  const t = useTranslations('quizBuilder');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const quiz = useQuiz(quizId);
  const curriculum = useCurriculum(course.id);

  if (!/^\d+$/.test(quizId)) return <NotFoundContent />;
  if (quiz.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-64 rounded-card" />
      </div>
    );
  }
  if (quiz.isError) {
    if (quiz.error instanceof ApiError && quiz.error.status === 404) return <NotFoundContent />;
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void quiz.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  // Another course of mine: this URL does not belong here.
  const belongs = quiz.data.lessonId
    ? !curriculum.data || findLesson(curriculum.data, quiz.data.lessonId) !== null
    : quiz.data.courseId === course.id;
  if (!belongs) return <NotFoundContent />;
  return <BuilderLoaded quiz={quiz.data} curriculum={curriculum.data} />;
}
