'use client';

import { SecuritySection } from '@/shared/components/security-section';
import { RadioOption } from '@/ui/components/form-controls';
import { cn } from '@/ui/lib/utils';
import { useLocale, useTranslations } from 'next-intl';
import { useSignOut } from '@/components/auth/use-sign-out';
import { FormSection } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { usePathname, useRouter } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { routes } from '@/lib/routes';

/** T-AUTH-05: change password, language, log out. */
export function SettingsPage() {
  const t = useTranslations('settings');
  const tl = useTranslations('language');
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const signOut = useSignOut();
  return (
    <PageContainer>
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="flex flex-col gap-7">
        <FormSection id="language-title" title={t('language')} description={t('languageHint')}>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{t('language')}</legend>
            {routing.locales.map((option) => (
              <RadioOption
                key={option}
                name="language"
                value={option}
                checked={option === locale}
                label={<span lang={option}>{tl(option)}</span>}
                onChange={() => {
                  router.replace(pathname, { locale: option });
                }}
                className={cn(
                  'rounded-control border bg-surface p-4 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                  option === locale ? 'border-text ring-1 ring-text' : 'border-border-strong',
                )}
              />
            ))}
          </fieldset>
        </FormSection>
        <SecuritySection
          signOut={signOut}
          afterSignOutPath={routes.login}
          canDeleteAccount={false}
        />
      </div>
    </PageContainer>
  );
}
