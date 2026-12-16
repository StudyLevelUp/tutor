import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ProfilePreview } from '@/components/profile/profile-preview';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('tutorProfile');
  return { title: t('preview') };
}

export default function ProfilePreviewPage() {
  return <ProfilePreview />;
}
