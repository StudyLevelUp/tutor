import { describe, expect, it, vi } from 'vitest';
import {
  STORAGE_PREFIX,
  VideoUpload,
  fileFingerprint,
  readSavedUpload,
  type PutPart,
  type UploadPhase,
  type UploadSession,
  type VideoUploadApi,
} from './video-upload';

const PART = 4;

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

/** A fake API whose storage keeps the parts it received. */
function fakeServer(fileSize: number) {
  const received = new Map<number, number>();
  let sessions = 0;
  const session = (uploadId: string): UploadSession => ({
    uploadId,
    videoId: 'v1',
    status: 'PENDING',
    sizeBytes: fileSize,
    partSizeBytes: PART,
    partCount: Math.ceil(fileSize / PART),
    uploadedParts: [...received].map(([partNumber, sizeBytes]) => ({ partNumber, sizeBytes })),
  });
  const api = {
    initiate: vi.fn(() => {
      sessions += 1;
      return Promise.resolve(session(`u${String(sessions)}`));
    }),
    session: vi.fn((uploadId: string) => Promise.resolve(session(uploadId))),
    partUrls: vi.fn((_uploadId: string, partNumbers: number[]) =>
      Promise.resolve(
        partNumbers.map((partNumber) => ({ partNumber, url: `part:${String(partNumber)}` })),
      ),
    ),
    complete: vi.fn(() => Promise.resolve('v1')),
    abort: vi.fn(() => Promise.resolve()),
  } satisfies VideoUploadApi;
  const putPart: PutPart = (url, body, onProgress) => {
    const partNumber = Number(url.split(':')[1]);
    onProgress(body.size / 2);
    received.set(partNumber, body.size);
    onProgress(body.size);
    return Promise.resolve();
  };
  return { api, putPart, received };
}

const file = (size: number) =>
  new File([new Uint8Array(size)], 'lesson.mp4', { type: 'video/mp4', lastModified: 1 });

function setup(
  size: number,
  overrides: Partial<ConstructorParameters<typeof VideoUpload>[0]> = {},
) {
  const server = fakeServer(size);
  const storage = memoryStorage();
  const phases: UploadPhase[] = [];
  const upload = new VideoUpload({
    api: server.api,
    putPart: server.putPart,
    file: file(size),
    mimeType: 'video/mp4',
    storageKey: 'course-preview:1',
    storage,
    retryDelays: [0, 0],
    onPhase: (phase) => phases.push(phase),
    ...overrides,
  });
  return { server, storage, phases, upload };
}

describe('VideoUpload', () => {
  it('sends every part, completes and forgets the saved upload', async () => {
    const { server, storage, phases, upload } = setup(10);
    await expect(upload.start()).resolves.toBe('v1');
    expect([...server.received.keys()].sort()).toEqual([1, 2, 3]);
    expect(server.received.get(3)).toBe(2);
    expect(phases).toEqual(['preparing', 'uploading', 'completing', 'done']);
    expect(upload.progress().percent).toBe(100);
    expect(storage.map.size).toBe(0);
  });

  it('sends the length read in the browser when known', async () => {
    const withLength = setup(10, { durationSeconds: 754 });
    await withLength.upload.start();
    expect(withLength.server.api.initiate).toHaveBeenCalledWith({
      fileName: 'lesson.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 10,
      durationSeconds: 754,
    });
    const unknown = setup(10, { durationSeconds: null });
    await unknown.upload.start();
    expect(unknown.server.api.initiate).toHaveBeenCalledWith({
      fileName: 'lesson.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 10,
    });
  });

  it('continues a remembered upload of the same file and skips received parts', async () => {
    const { server, storage, upload } = setup(12);
    server.received.set(1, PART);
    server.received.set(2, PART);
    storage.setItem(
      `${STORAGE_PREFIX}course-preview:1`,
      JSON.stringify({
        uploadId: 'old',
        fingerprint: fileFingerprint(file(12)),
        fileName: 'lesson.mp4',
        sizeBytes: 12,
      }),
    );
    const put = vi.fn(server.putPart);
    const resumed = new VideoUpload({
      api: server.api,
      putPart: put,
      file: file(12),
      mimeType: 'video/mp4',
      storageKey: 'course-preview:1',
      storage,
      retryDelays: [0],
    });
    await expect(resumed.start()).resolves.toBe('v1');
    expect(server.api.initiate).not.toHaveBeenCalled();
    expect(server.api.session).toHaveBeenCalledWith('old');
    expect(put).toHaveBeenCalledTimes(1);
    expect(upload.phase).toBe('idle');
  });

  it('ignores a saved upload of a different file', async () => {
    const { server, storage, upload } = setup(8);
    storage.setItem(
      `${STORAGE_PREFIX}course-preview:1`,
      JSON.stringify({ uploadId: 'other', fingerprint: 'x:1:1', fileName: 'x', sizeBytes: 1 }),
    );
    await upload.start();
    expect(server.api.session).not.toHaveBeenCalled();
    expect(server.api.initiate).toHaveBeenCalledOnce();
  });

  it('retries a failed part with a fresh URL', async () => {
    let failures = 1;
    const { server, upload } = setup(4, {});
    const flaky: PutPart = (url, body, onProgress, signal) => {
      if (failures > 0) {
        failures -= 1;
        return Promise.reject(new Error('503'));
      }
      return server.putPart(url, body, onProgress, signal);
    };
    const retrying = new VideoUpload({
      api: server.api,
      putPart: flaky,
      file: file(4),
      mimeType: 'video/mp4',
      storageKey: 'k',
      storage: null,
      retryDelays: [0, 0],
    });
    await expect(retrying.start()).resolves.toBe('v1');
    expect(server.api.partUrls).toHaveBeenCalledTimes(2);
    expect(upload.phase).toBe('idle');
  });

  it('fails after the last retry, keeps the saved upload and can resume', async () => {
    let broken = true;
    const { server, storage } = setup(8);
    const put: PutPart = (url, body, onProgress, signal) =>
      broken ? Promise.reject(new Error('offline')) : server.putPart(url, body, onProgress, signal);
    const upload = new VideoUpload({
      api: server.api,
      putPart: put,
      file: file(8),
      mimeType: 'video/mp4',
      storageKey: 'course-preview:1',
      storage,
      retryDelays: [0, 0],
    });
    await expect(upload.start()).resolves.toBeNull();
    expect(upload.phase).toBe('failed');
    expect(readSavedUpload('course-preview:1', storage)?.uploadId).toBe('u1');
    broken = false;
    await expect(upload.resume()).resolves.toBe('v1');
    expect(server.api.initiate).toHaveBeenCalledOnce();
  });

  it('pauses the parts in flight and resumes later', async () => {
    const { server, storage } = setup(8);
    let release: (() => void) | null = null;
    const slow: PutPart = (url, body, onProgress, signal) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new Error('aborted'));
        });
        release = () => {
          void server.putPart(url, body, onProgress, signal).then(resolve);
        };
      });
    const upload = new VideoUpload({
      api: server.api,
      putPart: slow,
      file: file(8),
      mimeType: 'video/mp4',
      storageKey: 'course-preview:1',
      storage,
      concurrency: 1,
      retryDelays: [0],
    });
    const first = upload.start();
    await vi.waitFor(() => {
      expect(release).not.toBeNull();
    });
    upload.pause();
    await expect(first).resolves.toBeNull();
    expect(upload.phase).toBe('paused');

    const resumed = upload.resume();
    for (let i = 0; i < 2; i += 1) {
      release = null;
      await vi.waitFor(() => {
        expect(release).not.toBeNull();
      });
      (release as unknown as () => void)();
    }
    await expect(resumed).resolves.toBe('v1');
    expect(server.received.size).toBe(2);
  });

  it('cancel aborts the server session and forgets it', async () => {
    const { server, storage } = setup(8);
    const hang: PutPart = (_url, _body, _onProgress, signal) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => {
          reject(new Error('aborted'));
        });
      });
    const upload = new VideoUpload({
      api: server.api,
      putPart: hang,
      file: file(8),
      mimeType: 'video/mp4',
      storageKey: 'course-preview:1',
      storage,
      retryDelays: [0],
    });
    const running = upload.start();
    await vi.waitFor(() => {
      expect(upload.phase).toBe('uploading');
    });
    await upload.cancel();
    await expect(running).resolves.toBeNull();
    expect(upload.phase).toBe('cancelled');
    expect(server.api.abort).toHaveBeenCalledWith('u1');
    expect(storage.map.size).toBe(0);
  });
});
