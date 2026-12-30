'use client';

import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { LanguageSwitch } from '@/ui/components/language-switch';
import { hasLocale, useLocale, useTranslations } from 'next-intl';
import { Languages } from 'lucide-react';
import { useTransition } from 'react';
import { cn } from '@/ui/lib/utils';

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
 * One row for menus: names the other language in its own script and switches
 * to it, keeping the current page (side menu of the tutor app).
 */
export function LanguageRow({ className }: { className?: string }) {
  const t = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const next = routing.locales.find((value) => value !== locale) ?? locale;
  return (
    <button
      type="button"
      disabled={pending}
      lang={next}
      onClick={() => {
        const query = window.location.search;
        startTransition(() => {
          router.replace(`${pathname}${query}`, { locale: next });
        });
      }}
      className={cn(
        'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left text-base text-text-muted transition-colors hover:bg-surface-muted hover:text-text disabled:opacity-60 md:text-sm',
        className,
      )}
    >
      <Languages aria-hidden="true" className="size-[1.125rem]" />
      <span className="flex-1">{t(next)}</span>
      <span lang={locale} className="text-xs text-text-muted">
        {t('label')}
      </span>
    </button>
  );
}
