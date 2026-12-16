'use client';

import { useVideosApi } from '@/api/videos';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mimeTypeOf } from '@/lib/files';
import { useLeaveWarning } from '@/lib/use-leave-warning';
import { readVideoDuration } from '@/lib/video-duration';
import {
  VideoUpload,
  forgetSavedUpload,
  readSavedUpload,
  xhrPutPart,
  type SavedUpload,
  type UploadPhase,
  type UploadProgress,
  type VideoUploadApi,
} from '@/lib/video-upload';

const ACTIVE: UploadPhase[] = ['preparing', 'uploading', 'completing'];

/**
 * React wrapper around VideoUpload for one place (a course preview, a lesson).
 * `onUploaded` gets the video id once the API has the whole file; attaching
 * it to the course or lesson is the caller's job.
 */
export function useVideoUpload({
  storageKey,
  onUploaded,
}: {
  storageKey: string;
  onUploaded: (videoId: string) => Promise<void> | void;
}) {
  const videosApi = useVideosApi();
  const uploadRef = useRef<VideoUpload | null>(null);
  const [phase, setPhase] = useState<UploadPhase>('idle');
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [interrupted, setInterrupted] = useState<SavedUpload | null>(null);
  useLeaveWarning(ACTIVE.includes(phase));

  // An upload stopped by a reload or a closed tab (read after mount: no localStorage on the server).
  useEffect(() => {
    const timer = setTimeout(() => {
      setInterrupted(readSavedUpload(storageKey));
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [storageKey]);

  // Leaving the page pauses the parts in flight; the saved id allows resuming later.
  useEffect(
    () => () => {
      uploadRef.current?.pause();
    },
    [],
  );

  const uploadApi = useMemo<VideoUploadApi>(
    () => ({
      initiate: (file) => videosApi.initiateUpload(file),
      session: (uploadId) => videosApi.getUpload(uploadId),
      partUrls: (uploadId, partNumbers) => videosApi.getPartUrls(uploadId, partNumbers),
      complete: async (uploadId) => (await videosApi.completeUpload(uploadId)).id,
      abort: (uploadId) => videosApi.abortUpload(uploadId),
    }),
    [videosApi],
  );

  const run = useCallback(
    async (upload: VideoUpload, resume: boolean) => {
      const videoId = resume ? await upload.resume() : await upload.start();
      if (upload.phase === 'failed') setError(upload.error);
      if (videoId) {
        setInterrupted(null);
        try {
          await onUploaded(videoId);
        } finally {
          uploadRef.current = null;
          setPhase('idle');
          setProgress(null);
          setFileName(null);
        }
      }
    },
    [onUploaded],
  );

  const start = useCallback(
    async (file: File) => {
      uploadRef.current?.pause();
      setError(null);
      setFileName(file.name);
      setPhase('preparing');
      // The API keeps the browser's reading of the length until processing reports the real one.
      const durationSeconds = await readVideoDuration(file);
      const upload = new VideoUpload({
        api: uploadApi,
        putPart: xhrPutPart,
        file,
        durationSeconds,
        mimeType: mimeTypeOf(file),
        storageKey,
        onPhase: setPhase,
        onProgress: setProgress,
      });
      uploadRef.current = upload;
      setProgress(upload.progress());
      void run(upload, false);
    },
    [run, storageKey, uploadApi],
  );

  const pause = useCallback(() => {
    uploadRef.current?.pause();
  }, []);

  const resume = useCallback(() => {
    const upload = uploadRef.current;
    if (!upload) return;
    setError(null);
    void run(upload, true);
  }, [run]);

  const cancel = useCallback(async () => {
    const upload = uploadRef.current;
    uploadRef.current = null;
    if (upload) await upload.cancel();
    setPhase('idle');
    setProgress(null);
    setFileName(null);
    setError(null);
  }, []);

  /** Drop the record of an interrupted upload (the parts expire on the server). */
  const discardInterrupted = useCallback(() => {
    forgetSavedUpload(storageKey);
    setInterrupted(null);
  }, [storageKey]);

  return {
    phase,
    progress,
    error,
    fileName,
    interrupted,
    start,
    pause,
    resume,
    cancel,
    discardInterrupted,
  };
}
