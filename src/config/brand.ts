/**
 * Product identity in one place: renaming the product (or swapping the logo)
 * is a change to this file and to the logo component only.
 */
export const brand = {
  /** Short product name, used in titles, headers and the web app manifest. */
  name: 'eLearner',
  /** The web address, shown with the name where space allows (eLearner.lk). */
  domain: 'elearner.lk',
  /** Shown under the logo and in page descriptions, per interface language. */
  tagline: {
    si: 'තහවුරු කළ ලාංකික ගුරුවරුන්ගෙන් A/L වීඩියෝ පාඩම්, හැම පාඩමකම පසුගිය ප්‍රශ්න පුහුණුව සමඟ. සිංහල සහ ඉංග්‍රීසි මාධ්‍යයෙන්.',
    en: 'A/L video lessons from verified Sri Lankan teachers, with past-paper practice in every lesson. In Sinhala and English medium.',
  },
  /** App names in the browser tab and the installed app. */
  apps: {
    student: 'eLearner',
    tutor: 'eLearner Tutor',
    admin: 'eLearner Admin',
  },
  /** Theme colour of the browser UI on mobile (matches --color-background). */
  themeColor: '#F8F8F5',
  /** Contact for the pilot (feedback, privacy questions). */
  supportEmail: 'info@elearner.lk',
} as const;

export type Brand = typeof brand;
