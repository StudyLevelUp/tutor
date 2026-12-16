import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AcceptInviteForm } from '@/components/auth/accept-invite-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tutorAuth');
  // The URL carries a one-time token: keep it out of search engines and referrers.
  return { title: t('inviteMetaTitle'), robots: { index: false }, referrer: 'no-referrer' };
}

/** Opened from the invitation email: /accept-invite?token=… (T-AUTH-01). */
export default async function AcceptInvitePage({
  searchParams,
}: PageProps<'/[locale]/accept-invite'>) {
  const { token } = await searchParams;
  return <AcceptInviteForm token={typeof token === 'string' && token ? token : null} />;
}
