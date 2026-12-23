import { describe, expect, it, vi } from 'vitest';
import {
  DirectUploadNotConfirmedError,
  MuxVideoUpload,
  type ChunkUploader,
  type DirectUploadApi,
} from './mux-video-upload';
import type { UploadPhase } from './video-upload';

type Listener = (event: CustomEvent) => void;

/** A stand-in for UpChunk: the test fires its events. */
function fakeUploader() {
  const listeners = new Map<string, Listener[]>();
  const uploader = {
    on: vi.fn((event: string, listener: Listener) => {
      listeners.set(event, [...(listeners.get(event) ?? []), listener]);
    }),
    pause: vi.fn(),
    resume: vi.fn(),
    abort: vi.fn(),
  } satisfies ChunkUploader;
  const emit = (event: string, detail?: unknown) => {
    for (const listener of listeners.get(event) ?? []) {
      listener(new CustomEvent(event, { detail }));
    }
  };
  return { uploader, emit };
}

function setup(options: { statuses?: string[]; initiate?: () => Promise<never> } = {}) {
  const statuses = [...(options.statuses ?? ['PROCESSING'])];
  let videos = 0;
  const api = {
    initiate: vi.fn(
      options.initiate ??
        (() => {
          videos += 1;
          return Promise.resolve({
            videoId: `v${String(videos)}`,
            uploadUrl: `https://storage.mux.test/${String(videos)}`,
          });
        }),
    ),
    complete: vi.fn(() => Promise.resolve(statuses.shift() ?? 'UPLOADING')),
    abort: vi.fn(() => Promise.resolve()),
  } satisfies DirectUploadApi;
  const uploaders: ReturnType<typeof fakeUploader>[] = [];
  const createUploader = vi.fn((_options: { endpoint: string; file: File }) => {
    const fake = fakeUploader();
    uploaders.push(fake);
    return fake.uploader;
  });
  const phases: UploadPhase[] = [];
  const file = new File([new Uint8Array(1000)], 'lesson.mp4', { type: 'video/mp4' });
  const upload = new MuxVideoUpload({
    api,
    createUploader,
    file,
    mimeType: 'video/mp4',
    durationSeconds: 61,
    confirmDelays: [0, 0, 0],
    sleep: () => Promise.resolve(),
    onPhase: (phase) => phases.push(phase),
  });
  const current = () => {
    const fake = uploaders.at(-1);
    if (!fake) throw new Error('no uploader yet');
    return fake;
  };
  return { api, upload, createUploader, uploaders, current, phases };
}

/** Lets pending promise callbacks run. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('MuxVideoUpload', () => {
  it('sends the file to the Mux URL and resolves once the API confirms it', async () => {
    const { api, upload, createUploader, current, phases } = setup({
      statuses: ['UPLOADING', 'PROCESSING'],
    });
    const result = upload.start();
    await tick();
    expect(api.initiate).toHaveBeenCalledWith({
      fileName: 'lesson.mp4',
      mimeType: 'video/mp4',
      sizeBytes: 1000,
      durationSeconds: 61,
    });
    expect(createUploader.mock.calls[0]?.[0].endpoint).toBe('https://storage.mux.test/1');

    current().emit('progress', 40);
    expect(upload.progress()).toMatchObject({ uploadedBytes: 400, percent: 40 });
    current().emit('success');

    await expect(result).resolves.toBe('v1');
    // Asked again while Mux was still taking the file in.
    expect(api.complete).toHaveBeenCalledTimes(2);
    expect(phases).toEqual(['preparing', 'uploading', 'completing', 'done']);
    expect(upload.progress().percent).toBe(100);
  });

  it('pauses and resumes the same upload', async () => {
    const { upload, uploaders, current } = setup();
    const first = upload.start();
    await tick();
    upload.pause();
    expect(current().uploader.pause).toHaveBeenCalled();
    await expect(first).resolves.toBeNull();
    expect(upload.phase).toBe('paused');

    const second = upload.resume();
    expect(current().uploader.resume).toHaveBeenCalled();
    expect(upload.phase).toBe('uploading');
    current().emit('success');
    await expect(second).resolves.toBe('v1');
    expect(uploaders).toHaveLength(1);
  });

  it('cancels: stops sending and deletes the video', async () => {
    const { api, upload, current } = setup();
    const result = upload.start();
    await tick();
    await upload.cancel();
    await expect(result).resolves.toBeNull();
    expect(current().uploader.abort).toHaveBeenCalled();
    expect(api.abort).toHaveBeenCalledWith('v1');
    expect(upload.phase).toBe('cancelled');
  });

  it('after a failed transfer, starts a new upload and drops the old one', async () => {
    const { api, upload, uploaders, current } = setup();
    const first = upload.start();
    await tick();
    current().emit('error', { message: 'Server responded with 503' });
    await expect(first).resolves.toBeNull();
    expect(upload.phase).toBe('failed');
    expect(upload.error).toEqual(new Error('Server responded with 503'));

    const second = upload.resume();
    await tick();
    expect(api.abort).toHaveBeenCalledWith('v1');
    expect(uploaders).toHaveLength(2);
    current().emit('success');
    await expect(second).resolves.toBe('v2');
  });

  it('when Mux is slow to confirm, a retry only asks again', async () => {
    const { api, upload, uploaders, current } = setup({ statuses: [] });
    const first = upload.start();
    await tick();
    current().emit('success');
    await expect(first).resolves.toBeNull();
    expect(upload.error).toBeInstanceOf(DirectUploadNotConfirmedError);

    api.complete.mockResolvedValueOnce('READY');
    await expect(upload.resume()).resolves.toBe('v1');
    expect(uploaders).toHaveLength(1);
    expect(api.abort).not.toHaveBeenCalled();
  });

  it('pausing before the first chunk drops that upload and starts over on resume', async () => {
    const { api, upload, uploaders, current } = setup();
    const first = upload.start();
    upload.pause();
    await expect(first).resolves.toBeNull();
    await tick();
    // The upload created meanwhile is dropped, nothing is sent.
    expect(api.abort).toHaveBeenCalledWith('v1');
    expect(uploaders).toHaveLength(0);

    const second = upload.resume();
    await tick();
    current().emit('success');
    await expect(second).resolves.toBe('v2');
  });

  it('reports a refused start as a failure', async () => {
    const refused = new Error('503');
    const { upload } = setup({ initiate: () => Promise.reject(refused) });
    await expect(upload.start()).resolves.toBeNull();
    expect(upload.phase).toBe('failed');
    expect(upload.error).toBe(refused);
  });
});
