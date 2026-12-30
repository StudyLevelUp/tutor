'use client';

import type { SyllabusUnitDto } from '@/api/catalog';
import type { TutorLessonDto } from '@/api/lessons';
import {
  type LessonPastPaperQuestionsDto,
  type TutorPastPaperQuestionDto,
  usePastPaperQuestions,
  usePastPapersApi,
} from '@/api/past-papers';
import { queryKeys } from '@/api/query-keys';
import { useChapters } from '@/api/chapters';
import { useRunAction } from '@/lib/use-run-action';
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
import { useQueryClient } from '@tanstack/react-query';
import { Info, Link2, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EditorSection } from '@/components/common/section';
import { useEditRules } from '@/components/courses/editor/course-frame';
import { SyllabusTag } from '@/components/curriculum/syllabus-select';
import { formatClock } from '@/lib/clock';
import { PpqDialog } from './ppq-dialog';
import { SortableList } from '@/components/common/sortable-list';
import { useDialogTarget } from '@/lib/use-dialog-target';

const MAX_QUESTIONS = 200;

function QuestionCard({
  question,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  question: TutorPastPaperQuestionDto;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('lessonEditor.ppq');
  const name = t('questionName', { year: question.paperYear, number: question.questionNumber });
  return (
    <article className="flex gap-3 rounded-card border border-border bg-surface py-3 pr-2 pl-4">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <h3 className="text-ui font-semibold">{name}</h3>
        {question.questionText ? (
          <p className="line-clamp-3 text-sm whitespace-pre-line text-text-muted">
            {question.questionText}
          </p>
        ) : null}
        {question.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
          <img
            src={question.imageUrl}
            alt={t('imageOf', { name })}
            className="max-h-40 self-start rounded-control border border-border object-contain"
          />
        ) : null}
        <div className="flex flex-wrap items-center gap-1.5">
          {question.syllabusSubunit ? <SyllabusTag label={question.syllabusSubunit} /> : null}
          {question.chapter ? (
            <Badge tone="neutral">
              <Link2 aria-hidden="true" className="size-3.5" />
              {t('linkedTo', {
                time: formatClock(question.chapter.startSeconds),
                title: question.chapter.title,
              })}
            </Badge>
          ) : null}
        </div>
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

/** Past-paper questions of a lesson (T-PPQ-01..04). */
export function PpqSection({
  lesson,
  syllabus,
}: {
  lesson: TutorLessonDto;
  syllabus: SyllabusUnitDto[];
}) {
  const t = useTranslations('lessonEditor.ppq');
  const tm = useTranslations('courseEditor.ppq.modeHints');
  const tc = useTranslations('common');
  const pastPapersApi = usePastPapersApi();
  const rules = useEditRules();
  const queryClient = useQueryClient();
  const run = useRunAction();
  const key = queryKeys.pastPaperQuestions(lesson.id);
  const questions = usePastPaperQuestions(lesson.id);
  const videoReady = lesson.video?.status === 'READY';
  const chapters = useChapters(videoReady && lesson.video ? lesson.video.id : null);
  const [dialog, setDialog] = useState<{ question: TutorPastPaperQuestionDto | null } | null>(null);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<TutorPastPaperQuestionDto>();
  const [busy, setBusy] = useState(false);

  /** Questions change chapter links and the lesson's counts. */
  const store = (next: LessonPastPaperQuestionsDto) => {
    queryClient.setQueryData(key, next);
    void queryClient.invalidateQueries({ queryKey: queryKeys.lesson(lesson.id) });
    if (lesson.video)
      void queryClient.invalidateQueries({ queryKey: queryKeys.chapters(lesson.video.id) });
  };

  const reorder = (ids: string[]) => {
    const previous = queryClient.getQueryData<LessonPastPaperQuestionsDto>(key);
    if (previous) {
      const byId = new Map(previous.questions.map((item) => [item.id, item]));
      queryClient.setQueryData(key, {
        ...previous,
        questions: ids
          .map((id) => byId.get(id))
          .filter((item): item is TutorPastPaperQuestionDto => item !== undefined),
      });
    }
    void run(async () => pastPapersApi.reorder(lesson.id, ids)).then((next) => {
      if (next) queryClient.setQueryData(key, next);
      else if (previous) queryClient.setQueryData(key, previous);
    });
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    const next = await run(async () => pastPapersApi.remove(deleting.id), t('deleted'));
    setBusy(false);
    if (next) {
      store(next);
      closeDelete();
    }
  };

  const count = questions.data?.questions.length ?? 0;
  const canAdd = rules.canEdit && count < MAX_QUESTIONS;

  return (
    <EditorSection
      id="lesson-ppq-title"
      title={t('title')}
      description={t('hint')}
      actions={
        canAdd && questions.isSuccess ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setDialog({ question: null });
            }}
          >
            <Plus aria-hidden="true" className="size-5" />
            {t('add')}
          </Button>
        ) : undefined
      }
    >
      {questions.isPending ? (
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-2">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : questions.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void questions.refetch()}>{tc('retry')}</Button>}
        />
      ) : (
        <>
          <p className="flex gap-2 text-sm text-text-muted">
            <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-text-muted" />
            <span>
              {t('modeNote', { mode: tm(questions.data.displayMode) })}{' '}
              {questions.data.displayMode === 'DOCUMENT' ? t('documentOnlyNote') : null}
            </span>
          </p>
          {questions.data.questions.length === 0 ? (
            <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
              {t('empty')}
            </p>
          ) : (
            <SortableList
              items={questions.data.questions}
              label={t('listLabel')}
              itemLabel={(question) =>
                t('questionName', { year: question.paperYear, number: question.questionNumber })
              }
              disabled={!rules.canRestructure}
              className="gap-2"
              onReorder={reorder}
              renderItem={(question) => (
                <QuestionCard
                  question={question}
                  canEdit={rules.canEdit}
                  canDelete={rules.canRestructure}
                  onEdit={() => {
                    setDialog({ question });
                  }}
                  onDelete={() => {
                    askDelete(question);
                  }}
                />
              )}
            />
          )}
          {count >= MAX_QUESTIONS ? (
            <p className="text-sm text-text-muted">{t('full', { max: MAX_QUESTIONS })}</p>
          ) : null}
        </>
      )}
      <PpqDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        lessonId={lesson.id}
        question={dialog?.question ?? null}
        chapters={chapters.data?.chapters ?? []}
        syllabus={syllabus}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('deleteTitle', {
          name: deleting
            ? t('questionName', { year: deleting.paperYear, number: deleting.questionNumber })
            : '',
        })}
        confirmLabel={t('delete')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void remove()}
      />
    </EditorSection>
  );
}
