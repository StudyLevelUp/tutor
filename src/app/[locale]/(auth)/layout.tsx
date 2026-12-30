import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { BrandPanel } from '@/shared/components/auth-shell';
import { Logo } from '@/ui/components/logo';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';

/** Signed-out pages: logo, form and language on the left, the dark lesson panel on the right. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('shell');
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="flex min-w-0 flex-col px-4 py-6 md:px-8 md:py-9">
        <header>
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center gap-2.5"
            aria-label={brand.apps.tutor}
          >
            <Logo name={brand.name} className="[&>span]:text-lg [&>svg]:size-8" />
            <span className="rounded-chip border border-border-strong px-2 py-px text-[0.8125rem] font-medium">
              {t('tutorBadge')}
            </span>
          </Link>
        </header>
        <main id="main" className="flex flex-1">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[25rem] flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
          <a href={`mailto:${brand.supportEmail}`} className="underline underline-offset-4">
            {brand.supportEmail}
          </a>
          <LanguageSwitcher />
        </footer>
      </div>
      <BrandPanel />
    </div>
  );
}
