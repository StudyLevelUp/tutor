import type { Locale } from '@/i18n/routing';

/** Whole hours and remaining minutes, rounding seconds up to the next minute. */
export function splitDuration(totalSeconds: number): { hours: number; minutes: number } {
  const minutesTotal = Math.ceil(Math.max(0, totalSeconds) / 60);
  return { hours: Math.floor(minutesTotal / 60), minutes: minutesTotal % 60 };
}

/** "12:05" for a lesson length (minutes may exceed 59 for long lessons). */
export function splitClock(totalSeconds: number): { minutes: string; seconds: string } {
  const safe = Math.max(0, Math.round(totalSeconds));
  return {
    minutes: String(Math.floor(safe / 60)),
    seconds: String(safe % 60).padStart(2, '0'),
  };
}

/** Subject names come in both languages from the API. */
export function subjectName(
  subject: { nameSi: string; nameEn: string },
  locale: Locale | (string & {}),
): string {
  return locale === 'en' ? subject.nameEn : subject.nameSi;
}

/** Syllabus labels have an optional English title. */
export function syllabusTitle(
  label: { titleSi: string; titleEn: string | null },
  locale: Locale | (string & {}),
): string {
  return locale === 'en' && label.titleEn ? label.titleEn : label.titleSi;
}
