'use client';

import { ApiError } from '@/api/core';
import { queryKeys } from '@/api/query-keys';
import { useVideosApi, type VideoStatusDto } from '@/api/videos';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Spinner } from '@/ui/components/spinner';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQuery } from '@tanstack/react-query';
import { CircleAlert, Film, Pause, Play, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { StatusDot } from '@/components/common/section';
import { FILE_RULES } from '@/lib/files';
import { useFileCheck } from '@/lib/use-file-message';
import { useVideoUpload } from './use-video-upload';

const POLL_MS = 10_000;
const FINAL = new Set(['READY', 'FAILED']);

/** "1.4 MB/s", "about 3 min left" (§8.4). */
function useUploadText() {
  const t = useTranslations('upload.video');
  const format = useFormatter();
  return {
    speed: (bytesPerSecond: number) =>
      t('speed', {
        speed: format.number(bytesPerSecond / (1024 * 1024), { maximumFractionDigits: 1 }),
      }),
    timeLeft: (seconds: number) => {
      if (seconds < 60) return t('secondsLeft', { count: Math.max(1, seconds) });
      if (seconds < 3600) return t('minutesLeft', { count: Math.ceil(seconds / 60) });
      return t('hoursLeft', {
        hours: Math.floor(seconds / 3600),
        minutes: Math.ceil((seconds % 3600) / 60),
      });
    },
    size: (bytes: number) =>
      format.number(bytes / (1024 * 1024), {
        maximumFractionDigits: bytes < 10 * 1024 * 1024 ? 1 : 0,
      }),
  };
}

/** Polls a video until it is ready or failed (T-VID-02, §8.4: every 10 s). */
function useVideoStatus(
  initial: VideoStatusDto | null,
  onSettled: (video: VideoStatusDto) => void,
) {
  const videosApi = useVideosApi();
  const query = useQuery({
    queryKey: queryKeys.video(initial?.id ?? ''),
    queryFn: () => videosApi.getStatus(initial?.id ?? ''),
    enabled: initial !== null && !FINAL.has(initial.status),
    initialData: initial ?? undefined,
    refetchInterval: (current) =>
      current.state.data && FINAL.has(current.state.data.status) ? false : POLL_MS,
    refetchIntervalInBackground: false,
  });
  const video = query.data ?? initial;
  const settled = useEffectEvent(onSettled);
  const status = video?.status;
  useEffect(() => {
    if (!video || !initial || FINAL.has(initial.status) || !status || !FINAL.has(status)) return;
    const timer = setTimeout(() => {
      settled(video);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [status, initial, video]);
  return video;
}

function Duration({ seconds }: { seconds: number }) {
  const minutes = Math.floor(seconds / 60);
  return (
    <span className="tabular-nums">
      {minutes}:{String(Math.round(seconds % 60)).padStart(2, '0')}
    </span>
  );
}

/**
 * A video slot (a course preview or a lesson): choose a file, watch the
 * upload with pause/resume/cancel, then the processing status, then the
 * finished video with Replace and Remove (T-CRS-05, T-VID-01..03, 06, 09).
 */
export function VideoUploadPanel({
  video,
  storageKey,
  disabled = false,
  onAttach,
  onRemove,
  onSettled,
  preview,
  highlight = false,
}: {
  video: VideoStatusDto | null;
  /** Remembers an interrupted upload for this slot. */
  storageKey: string;
  disabled?: boolean;
  /** Attach the uploaded video; resolves once the course/lesson is updated. */
  onAttach: (videoId: string) => Promise<void>;
  /** Remove and delete the current video; resolves true on success. */
  onRemove: () => Promise<boolean>;
  /** Processing finished (ready or failed): refresh the owner. */
  onSettled: (video: VideoStatusDto) => void;
  /** Shown instead of the thumbnail once the video is ready, e.g. a player. */
  preview?: ReactNode;
  /** Adding this video is the next thing to do on the page. */
  highlight?: boolean;
}) {
  const t = useTranslations('upload.video');
  const tc = useTranslations('common');
  const text = useUploadText();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const upload = useVideoUpload({ storageKey, onUploaded: onAttach });
  const current = useVideoStatus(video, onSettled);

  const pick = (file: File | undefined) => {
    if (!file) return;
    const problem = checkFile(file, 'video');
    if (problem) toast.error(problem);
    else void upload.start(file);
  };

  const uploading =
    upload.phase !== 'idle' && upload.phase !== 'done' && upload.phase !== 'cancelled';
  const chooser = (
    <input
      ref={input}
      type="file"
      accept={FILE_RULES.video.accept}
      className="sr-only"
      tabIndex={-1}
      aria-label={t('choose')}
      onChange={(event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        pick(file);
      }}
    />
  );

  if (uploading) {
    const progress = upload.progress;
    const failed = upload.phase === 'failed';
    const paused = upload.phase === 'paused';
    const details = [
      progress
        ? `${text.size(progress.uploadedBytes)} / ${text.size(progress.totalBytes)} MB`
        : null,
      upload.phase === 'uploading' && progress?.bytesPerSecond
        ? text.speed(progress.bytesPerSecond)
        : null,
      upload.phase === 'uploading' &&
      progress?.secondsLeft !== null &&
      progress?.secondsLeft !== undefined
        ? text.timeLeft(progress.secondsLeft)
        : null,
    ].filter(Boolean);
    return (
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <div className="flex items-center gap-3">
          <Film aria-hidden="true" className="size-6 shrink-0 text-primary" />
          <p className="min-w-0 flex-1 truncate font-medium">{upload.fileName}</p>
          <StatusDot tone={failed ? 'danger' : paused ? 'warning' : 'ink'}>
            {t(`phase.${upload.phase}`)}
          </StatusDot>
        </div>
        <ProgressBar value={progress?.percent ?? 0} label={t('progressLabel')} />
        <p className="text-sm text-text-muted" aria-live="polite">
          <span className="font-medium text-text">{progress?.percent ?? 0}%</span>
          {details.length ? ` · ${details.join(' · ')}` : ''}
        </p>
        {failed ? (
          <p role="alert" className="text-sm text-danger">
            {upload.error instanceof ApiError
              ? errorMessage(upload.error)
              : t(upload.method === 'mux' ? 'failedHintRestart' : 'failedHint')}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {upload.phase === 'uploading' || upload.phase === 'preparing' ? (
            <Button type="button" variant="outline" size="sm" onClick={upload.pause}>
              <Pause aria-hidden="true" className="size-4" />
              {t('pause')}
            </Button>
          ) : null}
          {paused || failed ? (
            <Button type="button" variant="outline" size="sm" onClick={upload.resume}>
              {failed ? (
                <RotateCcw aria-hidden="true" className="size-4" />
              ) : (
                <Play aria-hidden="true" className="size-4" />
              )}
              {failed ? t('retry') : t('resume')}
            </Button>
          ) : null}
          {upload.phase === 'completing' ? (
            <p className="inline-flex items-center gap-2 text-sm text-text-muted">
              <Spinner className="size-4" />
              {t('finishing')}
            </p>
          ) : (
            <Button type="button" variant="ghost" size="sm" onClick={() => void upload.cancel()}>
              <X aria-hidden="true" className="size-4" />
              {t('cancel')}
            </Button>
          )}
        </div>
      </div>
    );
  }

  if (current) {
    const ready = current.status === 'READY';
    const failed = current.status === 'FAILED';
    return (
      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        {ready && preview ? preview : null}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div
            className={cn(
              'relative flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-control bg-surface-muted sm:w-48',
              ready && preview && 'hidden',
            )}
          >
            {ready && current.thumbnailUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL
              <img src={current.thumbnailUrl} alt="" className="size-full object-cover" />
            ) : failed ? (
              <CircleAlert aria-hidden="true" className="size-8 text-danger" />
            ) : (
              <Spinner className="size-8 text-primary" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusDot tone={ready ? 'success' : failed ? 'danger' : 'ink'}>
                {t(`status.${current.status}`)}
              </StatusDot>
              {ready && current.durationSeconds ? (
                <span className="text-sm text-text-muted">
                  <Duration seconds={current.durationSeconds} />
                </span>
              ) : null}
            </div>
            {current.fileName ? <p className="truncate font-medium">{current.fileName}</p> : null}
            <p className="text-sm text-text-muted" aria-live="polite">
              {failed
                ? (current.failureReason ?? t('processingFailed'))
                : ready
                  ? t('readyHint')
                  : t('processingHint')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden="true" className="size-4" />
            {t('replace')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={() => {
              setConfirmRemove(true);
            }}
          >
            <Trash2 aria-hidden="true" className="size-4" />
            {t('remove')}
          </Button>
        </div>
        {chooser}
        <ConfirmDialog
          open={confirmRemove}
          onOpenChange={setConfirmRemove}
          title={t('removeTitle')}
          description={t('removeText')}
          confirmLabel={t('remove')}
          cancelLabel={tc('cancel')}
          loading={removing}
          onConfirm={() => {
            setRemoving(true);
            void onRemove()
              .then((removed) => {
                if (removed) setConfirmRemove(false);
              })
              .finally(() => {
                setRemoving(false);
              });
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {upload.interrupted ? (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-control bg-warning-soft px-4 py-3 text-warning sm:flex-row sm:items-center"
        >
          <p className="flex-1">{t('interrupted', { name: upload.interrupted.fileName })}</p>
          <Button type="button" variant="ghost" size="sm" onClick={upload.discardInterrupted}>
            {t('discard')}
          </Button>
        </div>
      ) : null}
      <div
        onDragOver={(event) => {
          if (disabled) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => {
          setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) pick(event.dataTransfer.files[0]);
        }}
        className={cn(
          'flex flex-col items-center gap-3 rounded-card border border-dashed bg-surface px-4 py-10 text-center transition-colors',
          dragging ? 'border-primary bg-primary-soft' : 'border-text-muted/60',
          disabled && 'opacity-60',
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'flex size-12 items-center justify-center rounded-full',
            highlight ? 'bg-highlight' : 'bg-surface-muted',
          )}
        >
          <Upload className="size-5" />
        </span>
        <p className="text-[1.0625rem] font-semibold">{t('dropHere')}</p>
        <Button
          type="button"
          variant={highlight ? 'primary' : 'outline'}
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          {t('choose')}
        </Button>
        <p className="max-w-md text-sm text-text-muted">{t('hint')}</p>
      </div>
      {chooser}
    </div>
  );
}
