import type en from '@/i18n/messages/en.json';
import type { routing } from '@/i18n/routing';

// Typed message keys and locales for next-intl (t('nav.home') is checked).
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof en;
  }
}
