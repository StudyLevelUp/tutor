import { defineRouting } from 'next-intl/routing';

/**
 * English is the default interface language; Sinhala is one tap away. With
 * `as-needed`, English pages have no prefix (`/courses/x`) and Sinhala pages
 * do (`/si/courses/x`). A student's choice is kept in the NEXT_LOCALE cookie.
 */
export const routing = defineRouting({
  locales: ['en', 'si'],
  defaultLocale: 'en',
  localePrefix: 'as-needed',
  // Not the browser language: English unless the student chose Sinhala. The
  // apps' proxy.ts honours that saved choice.
  localeDetection: false,
});

export type Locale = (typeof routing.locales)[number];

/** BCP 47 tags for dates and numbers. */
export const intlLocale: Record<Locale, string> = {
  si: 'si-LK',
  en: 'en-LK',
};
