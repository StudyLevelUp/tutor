'use client';

import type { SyllabusUnitDto } from '@/api/catalog';
import { type TutorChapterDto, useChapters, useChaptersApi } from '@/api/chapters';
import { ApiError } from '@/api/core';
import type { TutorLessonDto } from '@/api/lessons';
import { queryKeys } from '@/api/query-keys';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { FieldMessage, Input, Label } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { Clock, Link2, Pencil, Play, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState, type RefObject } from 'react';
import { EditorSection } from '@/components/common/section';
import { useEditRules } from '@/components/courses/editor/course-frame';
import { SyllabusSubunitSelect, SyllabusTag } from '@/components/curriculum/syllabus-select';
import { formatClock, parseClock } from '@/lib/clock';
import { useDialogTarget } from '@/lib/use-dialog-target';

const MAX_CHAPTERS = 100;
const MAX_TITLE = 200;

export interface ChapterValues {
  startSeconds: number;
  title: string;
  syllabusSubunitId: number | null;
}

/** Time + title + topic, for adding a chapter or editing one in place. */
function ChapterForm({
  initial,
  durationSeconds,
  syllabus,
  videoRef,
  compact,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: TutorChapterDto | null;
  durationSeconds: number;
  syllabus: SyllabusUnitDto[];
  videoRef: RefObject<HTMLVideoElement | null>;
  /** In a row: no visible labels. */
  compact: boolean;
  submitLabel: string;
  /** Resolves to null when saved, otherwise the problem (shown under the time or as a form error). */
  onSubmit: (values: ChapterValues) => Promise<{ field: 'time' | 'form'; message: string } | null>;
  onCancel?: () => void;
}) {
  const t = useTranslations('lessonEditor.chapters');
  const tc = useTranslations('common');
  const id = useId();
  const [time, setTime] = useState(initial ? formatClock(initial.startSeconds) : '');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [tag, setTag] = useState(
    initial?.syllabusSubunit ? String(initial.syllabusSubunit.id) : '',
  );
  const [errors, setErrors] = useState<{ time?: string; title?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  const takeCurrentTime = () => {
    const video = videoRef.current;
    if (!video) return;
    setTime(formatClock(Math.floor(video.currentTime)));
    setErrors((current) => ({ ...current, time: undefined }));
  };

  const submit = async () => {
    const seconds = parseClock(time);
    const next: typeof errors = {};
    if (seconds === null) next.time = t('timeInvalid');
    else if (seconds >= durationSeconds) {
      next.time = t('timeTooLate', { length: formatClock(durationSeconds) });
    }
    if (!title.trim()) next.title = t('titleRequired');
    setErrors(next);
    if (next.time || next.title || seconds === null) return;
    setSaving(true);
    const problem = await onSubmit({
      startSeconds: seconds,
      title: title.trim(),
      syllabusSubunitId: tag ? Number(tag) : null,
    });
    setSaving(false);
    if (problem) {
      setErrors(problem.field === 'time' ? { time: problem.message } : { form: problem.message });
      return;
    }
    if (!initial) {
      setTitle('');
      setTime('');
      setTag('');
    }
  };

  const labelClass = compact ? 'sr-only' : undefined;
  return (
    <form
      noValidate
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <FormAlert message={errors.form ?? null} />
      <div className="grid gap-3 md:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_minmax(0,14rem)] md:items-start">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-time`} className={labelClass}>
            {t('time')}
          </Label>
          <div className="flex gap-1">
            <Input
              id={`${id}-time`}
              value={time}
              inputMode="numeric"
              placeholder="0:00"
              aria-invalid={errors.time ? true : undefined}
              aria-describedby={errors.time ? `${id}-time-error` : undefined}
              className="min-w-0 flex-1 font-mono"
              onChange={(event) => {
                setTime(event.target.value);
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={t('useCurrentTime')}
              title={t('useCurrentTime')}
              onClick={takeCurrentTime}
            >
              <Clock aria-hidden="true" className="size-5" />
            </Button>
          </div>
          {errors.time ? (
            <FieldMessage id={`${id}-time-error`} tone="error">
              {errors.time}
            </FieldMessage>
          ) : null}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${id}-title`} className={labelClass}>
            {t('chapterTitle')}
          </Label>
          <Input
            id={`${id}-title`}
            value={title}
            maxLength={MAX_TITLE}
            placeholder={t('titlePlaceholder')}
            aria-invalid={errors.title ? true : undefined}
            aria-describedby={errors.title ? `${id}-title-error` : undefined}
            onChange={(event) => {
              setTitle(event.target.value);
            }}
          />
          {errors.title ? (
            <FieldMessage id={`${id}-title-error`} tone="error">
              {errors.title}
            </FieldMessage>
          ) : null}
        </div>
        {syllabus.length ? (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor={`${id}-topic`} className={labelClass}>
              {t('topic')}
              {compact ? null : (
                <span className="font-normal text-text-muted"> ({tc('optional')})</span>
              )}
            </Label>
            <SyllabusSubunitSelect
              id={`${id}-topic`}
              syllabus={syllabus}
              value={tag}
              onChange={setTag}
            />
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" loading={saving}>
          {initial ? null : <Plus aria-hidden="true" className="size-4" />}
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" size="sm" disabled={saving} onClick={onCancel}>
            {tc('cancel')}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function ChapterEditor({
  videoId,
  durationSeconds,
  syllabus,
  videoRef,
}: {
  videoId: string;
  durationSeconds: number;
  syllabus: SyllabusUnitDto[];
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('lessonEditor.chapters');
  const tc = useTranslations('common');
  const chaptersApi = useChaptersApi();
  const rules = useEditRules();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const chapters = useChapters(videoId);
  const [editingId, setEditingId] = useState<string | null>(null);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<TutorChapterDto>();
  const [busy, setBusy] = useState(false);
  const key = queryKeys.chapters(videoId);

  /** Field errors on the time, and the chapter-time conflict, go under the time field. */
  const problemOf = (error: unknown) => {
    if (error instanceof ApiError) {
      const field = error.fieldErrors().startSeconds;
      if (error.code === 'CHAPTER_TIME_TAKEN' || field) {
        return { field: 'time' as const, message: errorMessage(error) };
      }
    }
    return { field: 'form' as const, message: errorMessage(error) };
  };

  const save = async (chapter: TutorChapterDto | null, values: ChapterValues) => {
    try {
      const next = chapter
        ? await chaptersApi.update(chapter.id, values)
        : await chaptersApi.create(videoId, values);
      queryClient.setQueryData(key, next);
      toast.success(chapter ? t('updated') : t('added'));
      setEditingId(null);
      return null;
    } catch (error) {
      return problemOf(error);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    try {
      queryClient.setQueryData(key, await chaptersApi.remove(deleting.id));
      toast.success(t('deleted'));
      closeDelete();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const seek = (seconds: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seconds;
    video.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };

  if (chapters.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-2">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
    );
  }
  if (chapters.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void chapters.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  const list = chapters.data.chapters;
  const full = list.length >= MAX_CHAPTERS;

  return (
    <div className="flex flex-col gap-4">
      {rules.canEdit && !full ? (
        <div className="rounded-card border border-border bg-surface p-4 md:p-5">
          <ChapterForm
            initial={null}
            durationSeconds={durationSeconds}
            syllabus={syllabus}
            videoRef={videoRef}
            compact={false}
            submitLabel={t('add')}
            onSubmit={(values) => save(null, values)}
          />
        </div>
      ) : null}
      {full ? <p className="text-sm text-text-muted">{t('full', { max: MAX_CHAPTERS })}</p> : null}

      {list.length === 0 ? (
        <p className="text-text-muted">{t('empty')}</p>
      ) : (
        <ol
          aria-label={t('listLabel')}
          className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface"
        >
          {list.map((chapter) => (
            <li key={chapter.id} className="px-3 py-1.5 md:px-4">
              {editingId === chapter.id ? (
                <ChapterForm
                  initial={chapter}
                  durationSeconds={durationSeconds}
                  syllabus={syllabus}
                  videoRef={videoRef}
                  compact
                  submitLabel={tc('save')}
                  onSubmit={(values) => save(chapter, values)}
                  onCancel={() => {
                    setEditingId(null);
                  }}
                />
              ) : (
                <div className="flex items-center gap-x-2 md:gap-x-3">
                  <button
                    type="button"
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-control px-2 font-mono text-sm hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    aria-label={t('playFrom', { time: formatClock(chapter.startSeconds) })}
                    onClick={() => {
                      seek(chapter.startSeconds);
                    }}
                  >
                    <Play aria-hidden="true" className="size-4" />
                    {formatClock(chapter.startSeconds)}
                  </button>
                  <span className="flex min-w-0 flex-1 flex-col gap-1 py-1.5 md:flex-row md:items-center md:justify-between md:gap-3">
                    <span className="min-w-0 text-ui font-medium break-words">{chapter.title}</span>
                    <span className="flex flex-wrap items-center gap-1.5 empty:hidden md:shrink-0">
                      {chapter.syllabusSubunit ? (
                        <SyllabusTag label={chapter.syllabusSubunit} />
                      ) : null}
                      {chapter.pastPaperQuestionId ? (
                        <Badge tone="neutral">
                          <Link2 aria-hidden="true" className="size-3.5" />
                          {t('linkedQuestion')}
                        </Badge>
                      ) : null}
                    </span>
                  </span>
                  {rules.canEdit ? (
                    <span className="flex shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t('edit', { name: chapter.title })}
                        onClick={() => {
                          setEditingId(chapter.id);
                        }}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t('delete', { name: chapter.title })}
                        onClick={() => {
                          askDelete(chapter);
                        }}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </span>
                  ) : null}
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('deleteTitle', { name: deleting?.title ?? '' })}
        description={deleting?.pastPaperQuestionId ? t('deleteLinkedText') : undefined}
        confirmLabel={t('deleteConfirm')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void remove()}
      />
    </div>
  );
}

/** Chapter marks on the lesson video (T-VID-04, T-VID-05). */
export function ChaptersSection({
  lesson,
  syllabus,
  videoRef,
}: {
  lesson: TutorLessonDto;
  syllabus: SyllabusUnitDto[];
  videoRef: RefObject<HTMLVideoElement | null>;
}) {
  const t = useTranslations('lessonEditor.chapters');
  const video = lesson.video;
  const ready = video?.status === 'READY' && video.durationSeconds !== null;
  return (
    <EditorSection id="lesson-chapters-title" title={t('title')} description={t('hint')}>
      {ready ? (
        <ChapterEditor
          videoId={video.id}
          durationSeconds={video.durationSeconds ?? 0}
          syllabus={syllabus}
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
