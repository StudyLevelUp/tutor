/**
 * Resumable video upload to the API's S3 multipart sessions (T-VID-01..03).
 *
 * The API hands out an upload session (part size, part count, parts already
 * received) and presigned URLs per part. Parts go straight from the browser
 * to storage, a few at a time, each retried with backoff. Pausing aborts the
 * parts in flight; resuming asks the API which parts arrived and sends the
 * rest. The upload id is remembered per file in localStorage, so choosing the
 * same file again after a reload continues where it stopped.
 *
 * Network calls are injected (`api`, `putPart`) so the logic is unit-tested.
 */

export interface UploadSession {
  uploadId: string;
  videoId: string;
  status: 'PENDING' | 'COMPLETED' | 'ABORTED';
  sizeBytes: number;
  partSizeBytes: number;
  partCount: number;
  uploadedParts: { partNumber: number; sizeBytes: number }[];
}

export interface VideoUploadApi {
  initiate: (file: {
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    durationSeconds?: number;
  }) => Promise<UploadSession>;
  session: (uploadId: string) => Promise<UploadSession>;
  partUrls: (
    uploadId: string,
    partNumbers: number[],
  ) => Promise<{ partNumber: number; url: string }[]>;
  /** Finishes the upload; resolves with the video id. */
  complete: (uploadId: string) => Promise<string>;
  abort: (uploadId: string) => Promise<void>;
}

/** PUTs one part; calls `onProgress` with the bytes sent so far. */
export type PutPart = (
  url: string,
  body: Blob,
  onProgress: (loaded: number) => void,
  signal: AbortSignal,
) => Promise<void>;

export type UploadPhase =
  'idle' | 'preparing' | 'uploading' | 'paused' | 'completing' | 'done' | 'failed' | 'cancelled';

export interface UploadProgress {
  uploadedBytes: number;
  totalBytes: number;
  /** 0-100, whole numbers. */
  percent: number;
  /** null until there is enough data for an estimate. */
  bytesPerSecond: number | null;
  secondsLeft: number | null;
}

export interface SavedUpload {
  uploadId: string;
  fingerprint: string;
  fileName: string;
  sizeBytes: number;
}

type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface VideoUploadOptions {
  api: VideoUploadApi;
  putPart: PutPart;
  file: File;
  mimeType: string;
  /** Length read from the file in the browser, when known (used until processing reports the real one). */
  durationSeconds?: number | null;
  /** Where the upload is remembered, e.g. `course-preview:12`. */
  storageKey: string;
  storage?: KeyValueStore | null;
  concurrency?: number;
  /** Wait before each try of a part; the length is the number of tries. */
  retryDelays?: number[];
  onPhase?: (phase: UploadPhase) => void;
  onProgress?: (progress: UploadProgress) => void;
  now?: () => number;
}

const URL_BATCH = 20;
const SPEED_WINDOW_MS = 8000;

export const STORAGE_PREFIX = 'elearner.video-upload.';

/** Same file = same name, size and modified time. */
export function fileFingerprint(file: File): string {
  return `${file.name}:${String(file.size)}:${String(file.lastModified)}`;
}

/** The interrupted upload remembered for this place, if any. */
export function readSavedUpload(
  storageKey: string,
  storage: KeyValueStore | null = safeLocalStorage(),
): SavedUpload | null {
  const raw = storage?.getItem(STORAGE_PREFIX + storageKey);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<SavedUpload>;
    return typeof value.uploadId === 'string' && typeof value.fingerprint === 'string'
      ? (value as SavedUpload)
      : null;
  } catch {
    return null;
  }
}

export function forgetSavedUpload(
  storageKey: string,
  storage: KeyValueStore | null = safeLocalStorage(),
): void {
  storage?.removeItem(STORAGE_PREFIX + storageKey);
}

function safeLocalStorage(): KeyValueStore | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

class Aborted extends Error {
  constructor() {
    super('aborted');
    this.name = 'AbortError';
  }
}

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return signal.aborted ? Promise.reject(new Aborted()) : Promise.resolve();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Aborted());
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export class VideoUpload {
  phase: UploadPhase = 'idle';
  error: unknown = null;

  private readonly options: Required<
    Omit<VideoUploadOptions, 'onPhase' | 'onProgress' | 'storage' | 'durationSeconds'>
  > &
    Pick<VideoUploadOptions, 'onPhase' | 'onProgress' | 'durationSeconds'> & {
      storage: KeyValueStore | null;
    };
  private session: UploadSession | null = null;
  private controller: AbortController | null = null;
  /** Bytes of finished parts. */
  private readonly finished = new Map<number, number>();
  /** Bytes sent so far of parts in flight. */
  private readonly inFlight = new Map<number, number>();
  private readonly urls = new Map<number, string>();
  private samples: { at: number; bytes: number }[] = [];

  constructor(options: VideoUploadOptions) {
    this.options = {
      concurrency: 3,
      retryDelays: [0, 3000, 10000, 30000],
      now: () => Date.now(),
      ...options,
      storage: options.storage === undefined ? safeLocalStorage() : options.storage,
    };
  }

  /** Starts, or continues a remembered upload of the same file. Resolves with the video id, or null when paused/cancelled/failed. */
  start(): Promise<string | null> {
    return this.run();
  }

  /** Continue after pause or a failure. */
  resume(): Promise<string | null> {
    return this.run();
  }

  pause(): void {
    if (this.phase !== 'uploading' && this.phase !== 'preparing') return;
    this.controller?.abort();
    this.setPhase('paused');
  }

  /** Stops and deletes the upload on the server. */
  async cancel(): Promise<void> {
    this.controller?.abort();
    this.setPhase('cancelled');
    const uploadId = this.session?.uploadId ?? this.saved()?.uploadId;
    forgetSavedUpload(this.options.storageKey, this.options.storage);
    if (uploadId) {
      try {
        await this.options.api.abort(uploadId);
      } catch {
        // Unfinished sessions expire on the server anyway.
      }
    }
  }

  progress(): UploadProgress {
    const totalBytes = this.options.file.size;
    let uploadedBytes = 0;
    for (const bytes of this.finished.values()) uploadedBytes += bytes;
    for (const bytes of this.inFlight.values()) uploadedBytes += bytes;
    uploadedBytes = Math.min(uploadedBytes, totalBytes);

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

  private setPhase(phase: UploadPhase): void {
    this.phase = phase;
    this.options.onPhase?.(phase);
  }

  private report(): void {
    const at = this.options.now();
    const { uploadedBytes } = this.progress();
    this.samples.push({ at, bytes: uploadedBytes });
    while (this.samples.length > 2 && at - (this.samples[0]?.at ?? at) > SPEED_WINDOW_MS) {
      this.samples.shift();
    }
    this.options.onProgress?.(this.progress());
  }

  private saved(): SavedUpload | null {
    const saved = readSavedUpload(this.options.storageKey, this.options.storage);
    return saved?.fingerprint === fileFingerprint(this.options.file) ? saved : null;
  }

  private async openSession(): Promise<UploadSession> {
    const { api, file, mimeType, storage, storageKey, durationSeconds } = this.options;
    const known = this.session?.uploadId ?? this.saved()?.uploadId;
    if (known) {
      try {
        const session = await api.session(known);
        if (session.status === 'PENDING') return session;
      } catch {
        // Expired or unknown: start a new session below.
      }
      forgetSavedUpload(storageKey, storage);
    }
    const session = await api.initiate({
      fileName: file.name,
      mimeType,
      sizeBytes: file.size,
      ...(durationSeconds ? { durationSeconds } : {}),
    });
    const saved: SavedUpload = {
      uploadId: session.uploadId,
      fingerprint: fileFingerprint(file),
      fileName: file.name,
      sizeBytes: file.size,
    };
    storage?.setItem(STORAGE_PREFIX + storageKey, JSON.stringify(saved));
    return session;
  }

  private partSize(session: UploadSession, partNumber: number): number {
    const start = (partNumber - 1) * session.partSizeBytes;
    return Math.min(session.partSizeBytes, this.options.file.size - start);
  }

  private async urlFor(
    session: UploadSession,
    partNumber: number,
    pending: number[],
  ): Promise<string> {
    const cached = this.urls.get(partNumber);
    if (cached) return cached;
    const batch = [
      partNumber,
      ...pending.filter((n) => !this.urls.has(n) && n !== partNumber),
    ].slice(0, URL_BATCH);
    const parts = await this.options.api.partUrls(session.uploadId, batch);
    for (const part of parts) this.urls.set(part.partNumber, part.url);
    const url = this.urls.get(partNumber);
    if (!url) throw new Error(`No upload URL for part ${String(partNumber)}`);
    return url;
  }

  private async sendPart(
    session: UploadSession,
    partNumber: number,
    pending: number[],
    signal: AbortSignal,
  ): Promise<void> {
    const { retryDelays, putPart, file } = this.options;
    const start = (partNumber - 1) * session.partSizeBytes;
    const body = file.slice(start, start + this.partSize(session, partNumber));
    let lastError: unknown = null;
    for (const delay of retryDelays) {
      await sleep(delay, signal);
      try {
        const url = await this.urlFor(session, partNumber, pending);
        await putPart(
          url,
          body,
          (loaded) => {
            this.inFlight.set(partNumber, loaded);
            this.report();
          },
          signal,
        );
        this.inFlight.delete(partNumber);
        this.finished.set(partNumber, body.size);
        this.report();
        return;
      } catch (error) {
        this.inFlight.delete(partNumber);
        if (signal.aborted) throw new Aborted();
        lastError = error;
        // The presigned URL may have expired: ask for a fresh one next time.
        this.urls.delete(partNumber);
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Upload failed');
  }

  private async run(): Promise<string | null> {
    if (['preparing', 'uploading', 'completing', 'done'].includes(this.phase)) return null;
    const controller = new AbortController();
    this.controller = controller;
    const { signal } = controller;
    this.error = null;
    this.samples = [];
    this.inFlight.clear();
    this.urls.clear();
    this.setPhase('preparing');

    try {
      const session = await this.openSession();
      if (signal.aborted) throw new Aborted();
      this.session = session;
      this.finished.clear();
      for (const part of session.uploadedParts) {
        if (part.sizeBytes === this.partSize(session, part.partNumber)) {
          this.finished.set(part.partNumber, part.sizeBytes);
        }
      }
      const pending = Array.from({ length: session.partCount }, (_, i) => i + 1).filter(
        (n) => !this.finished.has(n),
      );
      this.setPhase('uploading');
      this.report();

      const queue = [...pending];
      const worker = async () => {
        for (let next = queue.shift(); next !== undefined; next = queue.shift()) {
          await this.sendPart(session, next, queue, signal);
        }
      };
      const workers = Array.from(
        { length: Math.min(this.options.concurrency, pending.length) },
        worker,
      );
      // On the first failure stop the other workers too.
      await Promise.all(
        workers.map((promise) =>
          promise.catch((error: unknown) => {
            if (!signal.aborted) controller.abort();
            throw error;
          }),
        ),
      );

      this.setPhase('completing');
      const videoId = await this.options.api.complete(session.uploadId);
      forgetSavedUpload(this.options.storageKey, this.options.storage);
      this.setPhase('done');
      return videoId;
    } catch (error) {
      if (this.phase === 'paused' || this.phase === 'cancelled') return null;
      this.error = error;
      this.setPhase('failed');
      return null;
    } finally {
      if (this.controller === controller) this.controller = null;
    }
  }
}

/** Default part sender: XMLHttpRequest, because fetch cannot report upload progress. */
export const xhrPutPart: PutPart = (url, body, onProgress, signal) =>
  new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', url);
    xhr.upload.onprogress = (event) => {
      onProgress(event.loaded);
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else reject(new Error(`Part upload failed with ${String(xhr.status)}`));
    };
    xhr.onerror = () => {
      reject(new Error('Network error'));
    };
    xhr.onabort = () => {
      reject(new Aborted());
    };
    signal.addEventListener(
      'abort',
      () => {
        xhr.abort();
      },
      { once: true },
    );
    if (signal.aborted) {
      reject(new Aborted());
      return;
    }
    xhr.send(body);
  });
