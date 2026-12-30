'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { DropdownMenuItem } from '@/ui/components/dropdown-menu';
import { LanguageSwitch } from '@/ui/components/language-switch';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { Languages } from 'lucide-react';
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

/**
 * One menu row: names the other language in its own script and switches to it,
 * keeping the current page (account menu of the tutor app).
 */
export function LanguageMenuItem({ className }: { className?: string }) {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const next = routing.locales.find((value) => value !== locale) ?? locale;
  return (
    <DropdownMenuItem
      className={className}
      onSelect={() => {
        router.replace(`${pathname}${window.location.search}`, { locale: next });
      }}
    >
      <Languages aria-hidden="true" />
      <span lang={next} className="flex-1">
        {t(next)}
      </span>
      <span className="text-xs text-text-muted">{t('label')}</span>
    </DropdownMenuItem>
  );
}
