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
import { ArrowRight, Check, EyeOff, RotateCcw, Send, Undo2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { Section, StatusDot } from '@/components/common/section';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { routes } from '@/lib/routes';
import { useDialogTarget } from '@/lib/use-dialog-target';
import { useDateFormat } from '@/lib/use-date-format';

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
  // The first thing the tutor can fix is the next step.
  const next = items.find((item) => !item.passed && fixHref(item.key, course.id))?.key;
  return (
    <ul className="flex flex-col divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
      {items.map((item) => {
        const href = item.passed ? null : fixHref(item.key, course.id);
        const text = item.passed
          ? t(`passed.${item.key}`)
          : item.key === 'PREVIEW_VIDEO'
            ? t(`preview.${previewState(course)}`)
            : t(`failed.${item.key}`);
        return (
          <li
            key={item.key}
            className={cn(
              'flex flex-wrap items-center gap-4 px-5 py-3.5',
              item.key === next && 'bg-highlight',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-[1.125rem] shrink-0 items-center justify-center rounded-full',
                item.passed ? 'bg-text text-surface' : 'border border-text-muted bg-surface',
              )}
            >
              {item.passed ? <Check className="size-3" strokeWidth={3} /> : null}
            </span>
            <div className="flex min-w-0 flex-1 basis-36 flex-col">
              <span className="text-ui font-semibold">
                <span className="sr-only">{item.passed ? t('done') : t('todo')}: </span>
                {t(`labels.${item.key}`)}
              </span>
              <span className={cn('text-sm', item.key !== next && 'text-text-muted')}>{text}</span>
            </div>
            {href ? (
              <Button
                asChild
                variant={item.key === next ? 'primary' : 'outline'}
                className="ml-auto"
              >
                <Link href={href} aria-label={`${t('fix')}: ${t(`labels.${item.key}`)}`}>
                  {t('fix')}
                  <ArrowRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            ) : (
              <span aria-hidden="true" className="text-sm text-text-muted">
                {item.passed ? t('done') : t('todo')}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type Step = TutorCourseDto['status'];

/** The way to being published, with where this course is now (T-PUB-03). */
function StatusSteps({ status }: { status: Step }) {
  const t = useTranslations('publishing.steps');
  const steps: Step[] = [
    'DRAFT',
    ...(status === 'CHANGES_REQUESTED' ? (['CHANGES_REQUESTED'] as const) : []),
    'SUBMITTED',
    status === 'UNPUBLISHED' ? 'UNPUBLISHED' : 'PUBLISHED',
  ];
  const current = steps.indexOf(status);
  return (
    <ol className="flex gap-2 px-5 py-5 md:px-6" aria-label={t('label')}>
      {steps.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? 'step' : undefined}
          className={cn(
            'flex min-w-0 flex-1 flex-col gap-2 text-[0.8125rem] md:text-sm',
            index === current ? 'font-semibold' : 'text-text-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              'h-1.5 rounded-full',
              index < current ? 'bg-text' : index === current ? 'bg-highlight' : 'bg-track',
            )}
          />
          {t(step)}
        </li>
      ))}
    </ol>
  );
}

function History({ submissions }: { submissions: CourseSubmissionDto[] }) {
  const t = useTranslations('publishing.history');
  const formatDate = useDateFormat();
  const date = (value: string) => formatDate(value, { dateStyle: 'medium' });
  if (submissions.length === 0) {
    return (
      <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
        {t('empty')}
      </p>
    );
  }
  return (
    <ol className="divide-y divide-border rounded-card border border-border bg-surface">
      {submissions.map((submission) => {
        const decision = submission.decision;
        return (
          <li key={submission.id} className="flex flex-col gap-3 px-5 py-4 md:px-6">
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <StatusDot
                tone={
                  decision === 'APPROVED'
                    ? 'success'
                    : decision === 'CHANGES_REQUESTED'
                      ? 'warning'
                      : decision === 'REJECTED'
                        ? 'danger'
                        : 'ink'
                }
              >
                {decision ? t(`decision.${decision}`) : t('pending')}
              </StatusDot>
              <p className="text-sm text-text-muted">
                {t('submittedOn', { date: date(submission.submittedAt) })}
                {submission.decidedAt
                  ? `, ${t('decidedOn', { date: date(submission.decidedAt) })}`
                  : ''}
              </p>
            </div>
            {submission.reviewerComment ? (
              <div className="flex max-w-2xl flex-col gap-0.5">
                <p className="text-sm text-text-muted">{t('comment')}</p>
                <blockquote className="text-ui whitespace-pre-line">
                  {submission.reviewerComment}
                </blockquote>
              </div>
            ) : null}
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
          disabled={!ready}
          loading={busy}
          aria-describedby="submit-hint"
          onClick={() => {
            setConfirm('submit');
          }}
        >
          <Send aria-hidden="true" className="size-4" />
          {t('actions.submit')}
        </Button>
        <p id="submit-hint" className="text-sm sm:text-right">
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
    <div className="flex flex-col gap-9">
      <section
        aria-label={t('statusTitle')}
        className="overflow-hidden rounded-card border border-border bg-surface"
      >
        <StatusSteps status={status} />
        <div
          className={cn(
            'flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between md:px-6',
            canSubmit && ready ? 'bg-highlight' : 'border-t border-border',
          )}
        >
          <p className="max-w-xl text-ui">{t(`statusText.${status}`)}</p>
          {actions}
        </div>
      </section>

      {canSubmit || status === 'SUBMITTED' ? (
        <Section
          id="publish-checklist-title"
          title={t('checklist.title')}
          description={t('checklist.hint')}
          actions={
            readiness.data ? (
              <span className="text-sm text-text-muted">
                {t('checklist.progress', {
                  done: readiness.data.items.filter((item) => item.passed).length,
                  total: readiness.data.items.length,
                })}
              </span>
            ) : undefined
          }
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
            <Checklist course={course} items={readiness.data.items} />
          )}
        </Section>
      ) : null}

      <Section id="publish-history-title" title={t('history.title')}>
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
      </Section>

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
