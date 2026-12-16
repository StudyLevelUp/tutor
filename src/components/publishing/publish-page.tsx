'use client';

import { type TutorCourseDto, useStoreCourse } from '@/api/courses';
import {
  type CourseSubmissionDto,
  type PublishAction,
  type ReadinessItemDto,
  usePublishingApi,
  useReadiness,
  useSubmissions,
} from '@/api/publishing';
import { queryKeys } from '@/api/query-keys';
import { useRunAction } from '@/lib/use-run-action';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDashed,
  EyeOff,
  Hourglass,
  MessageSquareWarning,
  RotateCcw,
  Send,
  Undo2,
  XCircle,
} from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { SectionCard } from '@/components/common/section-card';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { routes } from '@/lib/routes';
import { useDialogTarget } from '@/lib/use-dialog-target';

type ItemKey = ReadinessItemDto['key'];

/** Where the tutor fixes each checklist item. */
function fixHref(key: ItemKey, courseId: string): string | null {
  switch (key) {
    case 'THUMBNAIL':
    case 'PREVIEW_VIDEO':
      return `${routes.course(courseId)}#media-title`;
    case 'READY_VIDEO_LESSON':
      return routes.curriculum(courseId);
    case 'REQUIRED_QUIZ':
      return routes.quizzes(courseId);
    case 'QUALIFICATION':
      return routes.qualifications;
    case 'TUTOR_APPROVED':
      return null;
  }
}

/** The failing text for the preview video depends on where it is stuck. */
function previewState(course: TutorCourseDto): 'missing' | 'processing' | 'failed' {
  const status = course.previewVideo?.status;
  if (!status) return 'missing';
  return status === 'FAILED' ? 'failed' : 'processing';
}

function Checklist({ course, items }: { course: TutorCourseDto; items: ReadinessItemDto[] }) {
  const t = useTranslations('publishing.checklist');
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => {
        const href = item.passed ? null : fixHref(item.key, course.id);
        const text = item.passed
          ? t(`passed.${item.key}`)
          : item.key === 'PREVIEW_VIDEO'
            ? t(`preview.${previewState(course)}`)
            : t(`failed.${item.key}`);
        return (
          <li key={item.key} className="flex flex-wrap items-center gap-3 py-3">
            {item.passed ? (
              <CheckCircle2 aria-hidden="true" className="size-6 shrink-0 text-success" />
            ) : (
              <Circle aria-hidden="true" className="size-6 shrink-0 text-text-muted" />
            )}
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="font-medium">
                <span className="sr-only">{item.passed ? t('done') : t('todo')}: </span>
                {t(`labels.${item.key}`)}
              </span>
              <span className="text-sm text-text-muted">{text}</span>
            </div>
            {href ? (
              <Button asChild variant="outline" size="sm">
                <Link href={href} aria-label={`${t('fix')}: ${t(`labels.${item.key}`)}`}>
                  {t('fix')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

const STEPS = ['DRAFT', 'SUBMITTED', 'PUBLISHED'] as const;

/** Draft → Submitted → Published, with where this course is now (T-PUB-03). */
function StatusSteps({ status }: { status: TutorCourseDto['status'] }) {
  const t = useTranslations('publishing.steps');
  const current =
    status === 'SUBMITTED' ? 1 : status === 'PUBLISHED' || status === 'UNPUBLISHED' ? 2 : 0;
  const labelOf = (step: (typeof STEPS)[number]) => {
    if (step === 'DRAFT' && status === 'CHANGES_REQUESTED') return t('CHANGES_REQUESTED');
    if (step === 'PUBLISHED' && status === 'UNPUBLISHED') return t('UNPUBLISHED');
    return t(step);
  };
  return (
    <ol className="flex items-start" aria-label={t('label')}>
      {STEPS.map((step, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={step}
            aria-current={active ? 'step' : undefined}
            className="flex flex-1 flex-col items-center gap-2 text-center"
          >
            <div className="flex w-full items-center">
              <span
                aria-hidden="true"
                className={cn(
                  'h-0.5 flex-1',
                  index === 0 ? 'invisible' : done || active ? 'bg-primary' : 'bg-border',
                )}
              />
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-full border-2 font-semibold',
                  done && 'border-primary bg-primary text-on-primary',
                  active && 'border-primary bg-primary-soft text-primary-hover',
                  !done && !active && 'border-border text-text-muted',
                )}
              >
                {done ? <CheckCircle2 className="size-5" /> : index + 1}
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  'h-0.5 flex-1',
                  index === STEPS.length - 1 ? 'invisible' : done ? 'bg-primary' : 'bg-border',
                )}
              />
            </div>
            <span
              className={cn('px-1 text-sm', active ? 'font-semibold text-text' : 'text-text-muted')}
            >
              {labelOf(step)}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function History({ submissions }: { submissions: CourseSubmissionDto[] }) {
  const t = useTranslations('publishing.history');
  const format = useFormatter();
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  if (submissions.length === 0) return <p className="text-text-muted">{t('empty')}</p>;
  return (
    <ol className="flex flex-col gap-4">
      {submissions.map((submission) => {
        const decision = submission.decision;
        const Icon =
          decision === 'APPROVED'
            ? CheckCircle2
            : decision === 'CHANGES_REQUESTED'
              ? MessageSquareWarning
              : decision === 'REJECTED'
                ? XCircle
                : Hourglass;
        return (
          <li key={submission.id} className="flex gap-3">
            <Icon
              aria-hidden="true"
              className={cn(
                'mt-0.5 size-5 shrink-0',
                decision === 'APPROVED' && 'text-success',
                decision === 'CHANGES_REQUESTED' && 'text-warning',
                decision === 'REJECTED' && 'text-danger',
                decision === null && 'text-primary',
              )}
            />
            <div className="flex min-w-0 flex-col gap-1">
              <p className="font-medium">{decision ? t(`decision.${decision}`) : t('pending')}</p>
              <p className="text-sm text-text-muted">
                {t('submittedOn', { date: date(submission.submittedAt) })}
                {submission.decidedAt
                  ? ` · ${t('decidedOn', { date: date(submission.decidedAt) })}`
                  : ''}
              </p>
              {submission.reviewerComment ? (
                <blockquote className="rounded-control border-l-4 border-warning/60 bg-surface-muted px-3 py-2 whitespace-pre-line">
                  <span className="sr-only">{t('comment')}: </span>
                  {submission.reviewerComment}
                </blockquote>
              ) : null}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

type Action = PublishAction;

/** Readiness & publishing (T-PUB-01..05). */
export function PublishPage() {
  const t = useTranslations('publishing');
  const tc = useTranslations('common');
  const publishingApi = usePublishingApi();
  const course = useEditedCourse();
  const storeCourse = useStoreCourse();
  const queryClient = useQueryClient();
  const run = useRunAction();
  const readiness = useReadiness(course.id);
  const submissions = useSubmissions(course.id);
  const {
    target: confirm,
    open: confirmOpen,
    show: setConfirm,
    close: closeConfirm,
    onOpenChange: onConfirmOpenChange,
  } = useDialogTarget<Action>();
  const [busy, setBusy] = useState(false);

  const act = async (action: Action) => {
    setBusy(true);
    const next = await run(async () => publishingApi.act(course.id, action), t(`done.${action}`));
    setBusy(false);
    closeConfirm();
    if (next) storeCourse(next);
    void queryClient.invalidateQueries({ queryKey: queryKeys.readiness(course.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.submissions(course.id) });
  };

  const status = course.status;
  const ready = readiness.data?.ready ?? false;
  const canSubmit =
    status === 'DRAFT' ||
    status === 'CHANGES_REQUESTED' ||
    (status === 'UNPUBLISHED' && course.requiresReview);

  let actions: ReactNode;
  if (canSubmit) {
    actions = (
      <div className="flex flex-col gap-2 sm:items-end">
        <Button
          size="lg"
          disabled={!ready}
          loading={busy}
          aria-describedby="submit-hint"
          onClick={() => {
            setConfirm('submit');
          }}
        >
          <Send aria-hidden="true" className="size-5" />
          {t('actions.submit')}
        </Button>
        <p id="submit-hint" className="text-sm text-text-muted sm:text-right">
          {ready ? t('actions.submitHint') : t('actions.submitBlocked')}
        </p>
      </div>
    );
  } else if (status === 'SUBMITTED') {
    actions = (
      <div className="flex flex-col gap-2 sm:items-end">
        <Button
          variant="outline"
          loading={busy}
          onClick={() => {
            setConfirm('withdraw');
          }}
        >
          <Undo2 aria-hidden="true" className="size-4" />
          {t('actions.withdraw')}
        </Button>
        <p className="text-sm text-text-muted sm:text-right">{t('actions.withdrawHint')}</p>
      </div>
    );
  } else if (status === 'PUBLISHED') {
    actions = (
      <div className="flex flex-col gap-2 sm:items-end">
        <Button
          variant="outline"
          loading={busy}
          onClick={() => {
            setConfirm('unpublish');
          }}
        >
          <EyeOff aria-hidden="true" className="size-4" />
          {t('actions.unpublish')}
        </Button>
        <p className="text-sm text-text-muted sm:text-right">{t('actions.unpublishHint')}</p>
      </div>
    );
  } else {
    // Unpublished with text-only changes: it can go live again without a review.
    actions = (
      <div className="flex flex-col gap-2 sm:items-end">
        <Button
          loading={busy}
          onClick={() => {
            setConfirm('republish');
          }}
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {t('actions.republish')}
        </Button>
        <p className="text-sm text-text-muted sm:text-right">{t('actions.republishHint')}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionCard id="publish-status-title" title={t('statusTitle')}>
        <StatusSteps status={status} />
        <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-start sm:justify-between">
          <p className="max-w-xl">{t(`statusText.${status}`)}</p>
          {actions}
        </div>
      </SectionCard>

      {canSubmit || status === 'SUBMITTED' ? (
        <SectionCard
          id="publish-checklist-title"
          title={t('checklist.title')}
          description={t('checklist.hint')}
        >
          {readiness.isPending ? (
            <div role="status" aria-label={tc('loading')} className="flex flex-col gap-2">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-12" />
              ))}
            </div>
          ) : readiness.isError ? (
            <ErrorState
              title={t('checklist.loadError')}
              action={<Button onClick={() => void readiness.refetch()}>{tc('retry')}</Button>}
            />
          ) : (
            <>
              <p
                className={cn(
                  'flex items-center gap-2 font-medium',
                  readiness.data.ready ? 'text-success' : 'text-text-muted',
                )}
              >
                {readiness.data.ready ? (
                  <CheckCircle2 aria-hidden="true" className="size-5" />
                ) : (
                  <CircleDashed aria-hidden="true" className="size-5" />
                )}
                {t('checklist.progress', {
                  done: readiness.data.items.filter((item) => item.passed).length,
                  total: readiness.data.items.length,
                })}
              </p>
              <Checklist course={course} items={readiness.data.items} />
            </>
          )}
        </SectionCard>
      ) : null}

      <SectionCard id="publish-history-title" title={t('history.title')}>
        {submissions.isPending ? (
          <Skeleton className="h-16" />
        ) : submissions.isError ? (
          <ErrorState
            title={t('history.loadError')}
            action={<Button onClick={() => void submissions.refetch()}>{tc('retry')}</Button>}
          />
        ) : (
          <History submissions={submissions.data} />
        )}
      </SectionCard>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={onConfirmOpenChange}
        title={confirm ? t(`confirm.${confirm}.title`) : ''}
        description={confirm ? t(`confirm.${confirm}.text`) : undefined}
        confirmLabel={confirm ? t(`actions.${confirm}`) : ''}
        cancelLabel={tc('cancel')}
        tone={confirm === 'unpublish' || confirm === 'withdraw' ? 'danger' : 'primary'}
        loading={busy}
        onConfirm={() => {
          if (confirm) void act(confirm);
        }}
      />
    </div>
  );
}
