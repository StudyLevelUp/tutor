'use client';

import type { TutorLessonDto } from '@/api/lessons';
import {
  type LessonVideoQuestionsDto,
  type TutorVideoQuestionDto,
  useVideoQuestions,
  useVideoQuestionsApi,
  videoQuestionKeys,
} from '@/api/video-questions';
import { EditorSection } from '@/components/common/section';
import { useEditRules } from '@/components/courses/editor/course-frame';
import { formatClock } from '@/lib/clock';
import { useDialogTarget } from '@/lib/use-dialog-target';
import { useRunAction } from '@/lib/use-run-action';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState, type RefObject } from 'react';
import { VideoQuestionForm } from './video-question-form';

const MAX_QUESTIONS = 50;

/** The player's time in whole seconds, as it plays or is moved. */
function useVideoSeconds(videoRef: RefObject<HTMLVideoElement | null>): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    // The <video> element is replaced when its signed URL is renewed: read it each time.
    const timer = window.setInterval(() => {
      setSeconds(Math.floor(videoRef.current?.currentTime ?? 0));
    }, 300);
    return () => {
      window.clearInterval(timer);
    };
  }, [videoRef]);
  return seconds;
}

function Questions({
  lessonId,
  videoId,
  durationSeconds,
  videoRef,
}: {
  lessonId: string;
  videoId: string;
  durationSeconds: number;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('lessonEditor.videoQuestions');
  const tc = useTranslations('common');
  const api = useVideoQuestionsApi();
  const rules = useEditRules();
  const run = useRunAction();
  const queryClient = useQueryClient();
  const query = useVideoQuestions(lessonId, videoId);
  const seconds = useVideoSeconds(videoRef);
  /** The open form: a question, or the time of a new one. */
  const [form, setForm] = useState<
    { question: TutorVideoQuestionDto } | { question: null; at: number } | null
  >(null);
  const remove = useDialogTarget<TutorVideoQuestionDto>();
  const [busy, setBusy] = useState(false);

  const store = (next: LessonVideoQuestionsDto) => {
    queryClient.setQueryData(videoQuestionKeys.videoQuestions(lessonId, videoId), next);
  };
  const act = async (action: () => Promise<LessonVideoQuestionsDto>, done: string) => {
    setBusy(true);
    const next = await run(action, done);
    setBusy(false);
    if (next) store(next);
    return Boolean(next);
  };

  if (query.isPending) {
    return (
      <div role="status" aria-label={tc('loading')}>
        <Skeleton className="h-16" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void query.refetch()}>{tc('retry')}</Button>}
      />
    );
  }

  const { questions } = query.data;
  const unchecked = questions.filter((question) => question.needsTimeCheck);
  // Past the end of the new video: these need a new time, not only a look.
  const tooLate = unchecked.some((question) => question.startSeconds >= durationSeconds);

  return (
    <div className="flex flex-col gap-4">
      {unchecked.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card bg-accent-soft px-4 py-3">
          <div className="min-w-0 flex-1 basis-72 text-ui">
            <p className="font-semibold">{t('checkTitle')}</p>
            <p>{tooLate ? t('checkTooLate') : t('checkText')}</p>
          </div>
          {rules.canEdit && unchecked.some((item) => item.startSeconds < durationSeconds) ? (
            <Button
              type="button"
              variant="outline"
              loading={busy && !remove.open}
              onClick={() => void act(() => api.confirmTimes(lessonId), t('checked'))}
            >
              {t('timesRight')}
            </Button>
          ) : null}
        </div>
      ) : null}

      {form ? (
        <VideoQuestionForm
          key={form.question?.id ?? 'new'}
          question={form.question}
          startSeconds={form.question ? form.question.startSeconds : form.at}
          durationSeconds={durationSeconds}
          videoRef={videoRef}
          onClose={() => {
            setForm(null);
          }}
          onSubmit={async (body) => {
            store(
              form.question
                ? await api.update(lessonId, form.question.id, body)
                : await api.create(lessonId, body),
            );
            toast.success(t('saved'));
            setForm(null);
          }}
        />
      ) : rules.canEdit && questions.length < MAX_QUESTIONS ? (
        <Button
          type="button"
          variant="highlight"
          className="self-start"
          onClick={() => {
            videoRef.current?.pause();
            setForm({ question: null, at: seconds });
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          {seconds > 0 ? t('addAt', { time: formatClock(seconds) }) : t('add')}
        </Button>
      ) : null}

      {questions.length === 0 && form ? null : questions.length === 0 ? (
        <p className="text-text-muted">{t('empty')}</p>
      ) : (
        <ol
          aria-label={t('title')}
          className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface"
        >
          {questions.map((question) => {
            const time = formatClock(question.startSeconds);
            return (
              <li key={question.id} className="flex items-center gap-2 px-2 py-2 md:gap-3 md:px-3">
                <button
                  type="button"
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 font-mono text-sm hover:bg-surface-muted"
                  aria-label={t('goTo', { time })}
                  onClick={() => {
                    const video = videoRef.current;
                    if (!video) return;
                    video.currentTime = question.startSeconds;
                    video.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
                  }}
                >
                  <Play aria-hidden="true" className="size-4" />
                  {time}
                </button>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-ui font-medium break-words">{question.questionText}</span>
                  <span className="text-sm text-text-muted">
                    {question.needsTimeCheck
                      ? t('notShown')
                      : question.answerCount > 0
                        ? t('results', {
                            percent: Math.round(
                              (question.correctCount / question.answerCount) * 100,
                            ),
                            correct: question.correctCount,
                            total: question.answerCount,
                          })
                        : t('noResults')}
                  </span>
                </span>
                {rules.canEdit ? (
                  <span className="flex shrink-0">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t('edit', { time })}
                      onClick={() => {
                        setForm({ question });
                      }}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={t('delete', { time })}
                      onClick={() => {
                        remove.show(question);
                      }}
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                    </Button>
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      )}

      <ConfirmDialog
        open={remove.open}
        onOpenChange={remove.onOpenChange}
        title={t('deleteTitle', { time: formatClock(remove.target?.startSeconds ?? 0) })}
        description={remove.target?.answerCount ? t('deleteText') : undefined}
        confirmLabel={t('deleteConfirm')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => {
          const { target } = remove;
          if (!target) return;
          void act(() => api.remove(lessonId, target.id), t('deleted')).then((done) => {
            if (!done) return;
            remove.close();
            if (form?.question?.id === target.id) setForm(null);
          });
        }}
      />
    </div>
  );
}

/** Questions inside the video: it stops at their time and asks the student. */
export function VideoQuestionsSection({
  lesson,
  videoRef,
}: {
  lesson: TutorLessonDto;
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('lessonEditor.videoQuestions');
  const { video } = lesson;
  return (
    <EditorSection id="lesson-video-questions-title" title={t('title')} description={t('hint')}>
      {video?.status === 'READY' && video.durationSeconds ? (
        <Questions
          key={video.id}
          lessonId={lesson.id}
          videoId={video.id}
          durationSeconds={video.durationSeconds}
          videoRef={videoRef}
        />
      ) : (
        <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
          {video ? t('needReady') : t('needVideo')}
        </p>
      )}
    </EditorSection>
  );
}
