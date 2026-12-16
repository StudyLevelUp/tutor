import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CurriculumBuilder } from '@/components/curriculum/curriculum-builder';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('curriculum');
  return { title: t('metaTitle') };
}

export default function CurriculumPage() {
  return <CurriculumBuilder />;
}
