import { brand } from '@/config/brand';
import { Link } from '@/i18n/navigation';
import { Logo } from '@/ui/components/logo';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { LanguageSwitcher } from '@/components/language-switcher';

/** Signed-out pages: logo and language switch, then the form beside the brand panel. */
export default function AuthLayout({ children }: { children: ReactNode }) {
  const t = useTranslations('shell');
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-4 md:px-6">
          <Link
            href="/login"
            className="flex min-h-11 items-center gap-2"
            aria-label={brand.apps.tutor}
          >
            <Logo name={brand.name} />
            <span className="rounded-md bg-primary-soft px-1.5 py-px text-xs font-semibold text-primary">
              {t('tutorBadge')}
            </span>
          </Link>
          <LanguageSwitcher />
        </div>
      </header>
      <main id="main" className="flex-1">
        {children}
      </main>
    </div>
  );
}
