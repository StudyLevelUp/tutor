/**
 * Chapter times (T-VID-04): typed as "m:ss" or "h:mm:ss", stored in seconds.
 */

/** "4:05", "1:02:09". */
export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = String(safe % 60).padStart(2, '0');
  return hours > 0
    ? `${String(hours)}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${String(minutes)}:${seconds}`;
}

/**
 * Seconds from "m:ss", "mm:ss", "h:mm:ss" or plain seconds ("75"); null when
 * the text is not a valid time. Seconds (and minutes after hours) must be
 * below 60.
 */
export function parseClock(text: string): number | null {
  const value = text.trim();
  if (/^\d+$/.test(value)) return Number(value);
  const match = /^(?:(\d+):)?(\d{1,3}):(\d{2})$/.exec(value);
  if (!match) return null;
  const [, hoursText, minutesText = '0', secondsText = '0'] = match;
  const hours = hoursText ? Number(hoursText) : 0;
  const minutes = Number(minutesText);
  const seconds = Number(secondsText);
  if (seconds >= 60 || (hoursText && minutes >= 60)) return null;
  return hours * 3600 + minutes * 60 + seconds;
}
