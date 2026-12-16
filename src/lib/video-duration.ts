/** API limit for a video's length. */
const MAX_SECONDS = 86_400;

/**
 * The length of a video file in whole seconds, read by the browser from its
 * metadata; null when the browser can't tell (e.g. some .mkv files) or takes
 * longer than `timeoutMs`. Browser only.
 */
export function readVideoDuration(file: File, timeoutMs = 5000): Promise<number | null> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    let settled = false;
    const finish = (seconds: number | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    const timer = setTimeout(() => {
      finish(null);
    }, timeoutMs);
    video.preload = 'metadata';
    video.muted = true;
    video.onloadedmetadata = () => {
      const seconds = Math.round(video.duration);
      finish(Number.isFinite(seconds) && seconds >= 1 ? Math.min(seconds, MAX_SECONDS) : null);
    };
    video.onerror = () => {
      finish(null);
    };
    video.src = url;
  });
}
