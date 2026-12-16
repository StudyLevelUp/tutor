import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { PublishPage } from '@/components/publishing/publish-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('publishing');
  return { title: t('metaTitle') };
}

export default function CoursePublishPage() {
  return <PublishPage />;
}
