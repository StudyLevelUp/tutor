import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ProfileSettings } from '@/components/profile/profile-settings';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tutorProfile');
  return { title: t('title') };
}

/** `?welcome=1` right after accepting the invitation shows the onboarding checklist. */
export default async function ProfilePage({ searchParams }: PageProps<'/[locale]/profile'>) {
  const { welcome } = await searchParams;
  return <ProfileSettings welcome={welcome === '1'} />;
}
