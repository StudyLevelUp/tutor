import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import { locale as rootLocale } from 'next/root-params';
import { routing } from './routing';

/**
 * next-intl request config shared by both apps (each app's src/i18n/request.ts
 * re-exports it). The locale comes from the `[locale]` root segment through
 * `next/root-params`, so pages and layouts do not have to pass it along and
 * can still be rendered statically.
 */
export default getRequestConfig(async () => {
  // Typed per app by `next typegen`; in this package the module is untyped.
  const requested = await (rootLocale as () => Promise<string | undefined>)();
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const messages = (
    (await import(`./messages/${locale}.json`)) as { default: Record<string, unknown> }
  ).default;
  return {
    locale,
    messages,
    timeZone: 'Asia/Colombo',
  };
});
