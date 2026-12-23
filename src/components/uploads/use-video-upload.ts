'use client';

import { useVideosApi } from '@/api/videos';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { mimeTypeOf } from '@/lib/files';
import { useLeaveWarning } from '@/lib/use-leave-warning';
import { readVideoDuration } from '@/lib/video-duration';
import {
  MuxVideoUpload,
  type CreateChunkUploader,
  type DirectUploadApi,
} from '@/lib/mux-video-upload';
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

/** Chunks sent to Mux: small enough that a retry on a weak connection is cheap. */
const MUX_CHUNK_KB = 8 * 1024;

type Upload = VideoUpload | MuxVideoUpload;
type UploadMethod = 'storage' | 'mux';

/**
 * React wrapper around one upload for one place (a course preview, a lesson).
 * The API says how to upload: to our storage (VideoUpload, resumable after a
 * reload) or straight to Mux (MuxVideoUpload). `onUploaded` gets the video id
 * once the file has arrived; attaching it to the course or lesson is the
 * caller's job.
 */
export function useVideoUpload({
  storageKey,
  onUploaded,
}: {
  storageKey: string;
  onUploaded: (videoId: string) => Promise<void> | void;
}) {
  const videosApi = useVideosApi();
  const uploadRef = useRef<Upload | null>(null);
  const [method, setMethod] = useState<UploadMethod>('storage');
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

  const directApi = useMemo<DirectUploadApi>(
    () => ({
      initiate: (file) => videosApi.initiateDirectUpload(file),
      complete: async (videoId) => (await videosApi.completeDirectUpload(videoId)).status,
      abort: (videoId) => videosApi.abortDirectUpload(videoId),
    }),
    [videosApi],
  );

  /** Asked before each upload, so switching the API over needs no new app version. */
  const chooseMethod = useCallback(async (): Promise<UploadMethod> => {
    try {
      return (await videosApi.getUploadOptions()).method;
    } catch {
      // An API without direct upload: the resumable upload always works.
      return 'storage';
    }
  }, [videosApi]);

  const run = useCallback(
    async (upload: Upload, resume: boolean) => {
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
      const [durationSeconds, chosen] = await Promise.all([
        readVideoDuration(file),
        chooseMethod(),
      ]);
      setMethod(chosen);
      const common = {
        file,
        durationSeconds,
        mimeType: mimeTypeOf(file),
        onPhase: setPhase,
        onProgress: setProgress,
      };
      let upload: Upload;
      if (chosen === 'mux') {
        // Loaded only in the browser, and only when it is needed.
        const { UpChunk } = await import('@mux/upchunk');
        const createUploader: CreateChunkUploader = ({ endpoint, file: body }) =>
          UpChunk.createUpload({
            endpoint,
            file: body,
            chunkSize: MUX_CHUNK_KB,
            attempts: 5,
            delayBeforeAttempt: 2,
          });
        upload = new MuxVideoUpload({ ...common, api: directApi, createUploader });
      } else {
        upload = new VideoUpload({
          ...common,
          api: uploadApi,
          putPart: xhrPutPart,
          storageKey,
        });
      }
      uploadRef.current = upload;
      setProgress(upload.progress());
      void run(upload, false);
    },
    [chooseMethod, directApi, run, storageKey, uploadApi],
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
    /** `mux` uploads start over after a failure; `storage` uploads keep their progress. */
    method,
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
