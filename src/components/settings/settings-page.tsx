'use client';

import { SecuritySection } from '@/shared/components/security-section';
import { useTranslations } from 'next-intl';
import { useSignOut } from '@/components/auth/use-sign-out';
import { LanguageSwitcher } from '@/components/language-switcher';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';

/** T-AUTH-05: change password, language, log out. */
export function SettingsPage() {
  const t = useTranslations('settings');
  const signOut = useSignOut();
  return (
    <PageContainer size="narrow">
      <PageHeader title={t('title')} />
      <section
        aria-labelledby="language-title"
        className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-soft"
      >
        <h2 id="language-title" className="text-lg font-semibold">
          {t('language')}
        </h2>
        <LanguageSwitcher className="self-start" />
        <p className="text-sm text-text-muted">{t('languageHint')}</p>
      </section>
      <SecuritySection signOut={signOut} afterSignOutPath={routes.login} canDeleteAccount={false} />
    </PageContainer>
  );
}
