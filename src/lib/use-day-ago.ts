'use client';

import { useNow, useTranslations } from 'next-intl';
import { useCallback } from 'react';

const DAY_MS = 86_400_000;
const dayNumber = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' });

/** Whole Sri Lanka calendar days from `date` to `now`. */
export function daysBetween(date: Date, now: Date): number {
  const start = (value: Date) => Date.parse(`${dayNumber.format(value)}T00:00:00Z`);
  return Math.round((start(now) - start(date)) / DAY_MS);
}

/** "Today", "Yesterday", "6 days ago", then weeks and months. */
export function useDayAgo(): (iso: string) => string {
  // Own words: some browsers have no Sinhala for relative times.
  const t = useTranslations('dayAgo');
  const now = useNow({ updateInterval: 5 * 60_000 });
  return useCallback(
    (iso: string) => {
      const days = Math.max(0, daysBetween(new Date(iso), now));
      if (days < 14) return t('days', { count: days });
      if (days < 60) return t('weeks', { count: Math.floor(days / 7) });
      return t('months', { count: Math.floor(days / 30) });
    },
    [t, now],
  );
}
