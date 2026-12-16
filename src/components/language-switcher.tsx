'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LanguageSwitch } from '@/ui/components/language-switch';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { useTransition } from 'react';

/** Sinhala / English switch wired to the locale-aware router (keeps the current page). */
export function LanguageSwitcher({ className }: { className?: string }) {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <LanguageSwitch
      className={className}
      label={t('label')}
      value={locale}
      disabled={pending}
      options={routing.locales.map((value) => ({ value, label: t(value) }))}
      onChange={(next) => {
        if (!hasLocale(routing.locales, next)) return;
        // Read at click time (not useSearchParams), so static pages need no Suspense.
        const query = window.location.search;
        startTransition(() => {
          router.replace(`${pathname}${query}`, { locale: next });
        });
      }}
    />
  );
}
