/**
 * Video upload straight from the browser to Mux (the API's direct upload).
 *
 * The API creates the video and a one-time Mux upload URL; the file goes to
 * Mux in chunks (Mux's UpChunk: each chunk retried, paused while offline),
 * never through our storage. Once Mux has the whole file the API is asked to
 * confirm it, so the video can be attached right away.
 *
 * Same controls as VideoUpload (start, pause, resume, cancel, progress).
 * Pause and resume work while the page stays open (a pause takes effect once
 * the chunk in flight has arrived); after a failure or a reload the upload
 * starts over, and the API cleans up the one left behind.
 *
 * Network calls are injected (`api`, `createUploader`) so the logic is unit-tested.
 */
import type { UploadPhase, UploadProgress } from './video-upload';

export interface DirectUploadApi {
  initiate: (file: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    durationSeconds?: number;
  }) => Promise<{ videoId: string; uploadUrl: string }>;
  /** Asks the API to confirm with Mux; resolves with the video status. */
  complete: (videoId: string) => Promise<string>;
  abort: (videoId: string) => Promise<void>;
}

/** The part of UpChunk used here. */
export interface ChunkUploader {
  on: (event: 'progress' | 'success' | 'error', listener: (event: CustomEvent) => void) => void;
  pause: () => void;
  resume: () => void;
  abort: () => void;
}

export type CreateChunkUploader = (options: { endpoint: string; file: File }) => ChunkUploader;

export interface MuxVideoUploadOptions {
  api: DirectUploadApi;
  createUploader: CreateChunkUploader;
  file: File;
  mimeType: string;
  durationSeconds?: number | null;
  /** Waits between confirmations while Mux is still taking the file in. */
  confirmDelays?: number[];
  onPhase?: (phase: UploadPhase) => void;
  onProgress?: (progress: UploadProgress) => void;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}

const SPEED_WINDOW_MS = 8000;
const UPLOADING = 'UPLOADING';

export class DirectUploadNotConfirmedError extends Error {
  constructor() {
    super('Mux has not confirmed the upload yet');
    this.name = 'DirectUploadNotConfirmedError';
  }
}

export class MuxVideoUpload {
  phase: UploadPhase = 'idle';
  error: unknown = null;

  private readonly options: Required<
    Omit<MuxVideoUploadOptions, 'onPhase' | 'onProgress' | 'durationSeconds'>
  > &
    Pick<MuxVideoUploadOptions, 'onPhase' | 'onProgress' | 'durationSeconds'>;
  private videoId: string | null = null;
  private uploader: ChunkUploader | null = null;
  /** Mux has the whole file; only the confirmation is left. */
  private sent = false;
  private uploadedBytes = 0;
  private samples: { at: number; bytes: number }[] = [];
  private settle: ((videoId: string | null) => void) | null = null;
  /** Counts begin() calls, so a superseded one drops what it created. */
  private attempt = 0;

  constructor(options: MuxVideoUploadOptions) {
    this.options = {
      confirmDelays: [0, 1000, 2000, 3000, 5000, 5000, 10000, 10000, 15000],
      now: () => Date.now(),
      sleep: (ms) =>
        new Promise((resolve) => {
          setTimeout(resolve, ms);
        }),
      ...options,
    };
  }

  /** Resolves with the video id once Mux has the file, or null when paused/cancelled/failed. */
  start(): Promise<string | null> {
    if (this.phase !== 'idle') return Promise.resolve(null);
    return this.begin();
  }

  /** Continue after a pause; after a failure, confirm again or start over. */
  resume(): Promise<string | null> {
    if (this.phase === 'paused') {
      if (!this.uploader) return this.begin();
      const result = this.waitForSettle();
      this.setPhase('uploading');
      this.uploader.resume();
      return result;
    }
    if (this.phase !== 'failed') return Promise.resolve(null);
    if (this.sent && this.videoId) {
      const result = this.waitForSettle();
      void this.confirm(this.videoId);
      return result;
    }
    // The chunks sent before the failure cannot be reused: start a new upload.
    void this.discard();
    return this.begin();
  }

  pause(): void {
    if (this.phase === 'preparing') {
      // Not sending yet: stop before the first chunk, start over on resume.
      void this.discard();
      this.setPhase('paused');
      this.finish(null);
      return;
    }
    if (this.phase !== 'uploading' || !this.uploader) return;
    this.uploader.pause();
    this.setPhase('paused');
    this.finish(null);
  }

  /** Stops and deletes the video on the server. */
  cancel(): Promise<void> {
    this.setPhase('cancelled');
    this.finish(null);
    return this.discard();
  }

  progress(): UploadProgress {
    const totalBytes = this.options.file.size;
    const uploadedBytes = Math.min(this.uploadedBytes, totalBytes);
    let bytesPerSecond: number | null = null;
    const first = this.samples[0];
    const last = this.samples.at(-1);
    if (first && last && last.at - first.at >= 1000) {
      bytesPerSecond = ((last.bytes - first.bytes) / (last.at - first.at)) * 1000;
    }
    const secondsLeft =
      bytesPerSecond && bytesPerSecond > 0
        ? Math.ceil((totalBytes - uploadedBytes) / bytesPerSecond)
        : null;
    return {
      uploadedBytes,
      totalBytes,
      percent: totalBytes === 0 ? 0 : Math.floor((uploadedBytes / totalBytes) * 100),
      bytesPerSecond,
      secondsLeft,
    };
  }

  private async begin(): Promise<string | null> {
    const result = this.waitForSettle();
    const attempt = ++this.attempt;
    this.error = null;
    this.sent = false;
    this.uploadedBytes = 0;
    this.samples = [];
    this.setPhase('preparing');
    const { api, file, mimeType, durationSeconds, createUploader } = this.options;
    try {
      const upload = await api.initiate({
        fileName: file.name,
        mimeType,
        sizeBytes: file.size,
        ...(durationSeconds ? { durationSeconds } : {}),
      });
      if (attempt !== this.attempt || this.phase !== 'preparing') {
        // Paused, cancelled or restarted while the upload was being created.
        api.abort(upload.videoId).catch(() => undefined);
        return await result;
      }
      this.videoId = upload.videoId;
      const uploader = createUploader({ endpoint: upload.uploadUrl, file });
      this.uploader = uploader;
      uploader.on('progress', (event) => {
        if (this.uploader !== uploader) return;
        this.uploadedBytes = (Number(event.detail) / 100) * file.size;
        this.report();
      });
      uploader.on('error', (event) => {
        if (this.uploader !== uploader || this.phase === 'cancelled') return;
        const detail = event.detail as { message?: unknown } | undefined;
        this.fail(
          new Error(typeof detail?.message === 'string' ? detail.message : 'Upload failed'),
        );
      });
      uploader.on('success', () => {
        if (this.uploader !== uploader || !this.videoId) return;
        this.sent = true;
        this.uploadedBytes = file.size;
        this.report();
        void this.confirm(this.videoId);
      });
      this.setPhase('uploading');
      this.report();
    } catch (error) {
      if (attempt === this.attempt && this.phase === 'preparing') this.fail(error);
    }
    return result;
  }

  /** Asks the API until Mux has confirmed the file (the video leaves UPLOADING). */
  private async confirm(videoId: string): Promise<void> {
    this.setPhase('completing');
    const { api, confirmDelays, sleep } = this.options;
    try {
      for (const delay of confirmDelays) {
        if (delay > 0) await sleep(delay);
        if (this.phase !== 'completing') return;
        const status = await api.complete(videoId);
        if (status !== UPLOADING) {
          this.uploader = null;
          this.setPhase('done');
          this.finish(videoId);
          return;
        }
      }
      throw new DirectUploadNotConfirmedError();
    } catch (error) {
      if (this.phase === 'completing') this.fail(error);
    }
  }

  /** Drops the current upload and, best effort, its video on the server. */
  private async discard(): Promise<void> {
    this.uploader?.abort();
    this.uploader = null;
    const videoId = this.videoId;
    this.videoId = null;
    this.sent = false;
    if (videoId) {
      try {
        await this.options.api.abort(videoId);
      } catch {
        // An upload the API cannot cancel any more is cleaned up on the server.
      }
    }
  }

  private fail(error: unknown): void {
    this.error = error;
    this.setPhase('failed');
    this.finish(null);
  }

  private waitForSettle(): Promise<string | null> {
    this.finish(null);
    return new Promise((resolve) => {
      this.settle = resolve;
    });
  }

  private finish(videoId: string | null): void {
    const settle = this.settle;
    this.settle = null;
    settle?.(videoId);
  }

  private setPhase(phase: UploadPhase): void {
    this.phase = phase;
    this.options.onPhase?.(phase);
  }

  private report(): void {
    const at = this.options.now();
    this.samples.push({ at, bytes: this.uploadedBytes });
    while (this.samples.length > 2 && at - (this.samples[0]?.at ?? at) > SPEED_WINDOW_MS) {
      this.samples.shift();
    }
    this.options.onProgress?.(this.progress());
  }
}
