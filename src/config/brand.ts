/**
 * Product identity in one place. "Sisu" is a working name: renaming the
 * product (or swapping the logo) is a change to this file only.
 */
export const brand = {
  /** Short product name, used in titles, headers and the web app manifest. */
  name: 'Sisu',
  /** Shown under the logo and in page descriptions, per interface language. */
  tagline: {
    si: 'A/L සඳහා ඔබේ ස්වයං අධ්‍යයන සහකරු',
    en: 'Your self-study companion for A/L',
  },
  /** App names in the browser tab and the installed app. */
  apps: {
    student: 'Sisu',
    tutor: 'Sisu Tutor',
    admin: 'Sisu Admin',
  },
  /** Theme colour of the browser UI on mobile (matches --color-primary). */
  themeColor: '#2F45C5',
  /** Contact for the pilot (feedback, privacy questions). */
  supportEmail: 'hello@sisu.lk',
} as const;

export type Brand = typeof brand;
