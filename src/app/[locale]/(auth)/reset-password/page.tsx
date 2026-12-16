import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ResetPasswordForm } from '@/shared/components/reset-password-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.reset');
  // The URL carries a one-time token: keep it out of search engines and referrers.
  return { title: t('metaTitle'), robots: { index: false }, referrer: 'no-referrer' };
}

/** Opened from the email link (?token=) or after asking for an SMS code (?identifier=). */
export default async function ResetPasswordPage({
  searchParams,
}: PageProps<'/[locale]/reset-password'>) {
  const { token, identifier } = await searchParams;
  return (
    <ResetPasswordForm
      token={typeof token === 'string' && token ? token : null}
      identifier={typeof identifier === 'string' && identifier ? identifier : null}
    />
  );
}
