import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CourseInsights } from '@/components/insights/course-insights';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('insights');
  return { title: t('metaTitle') };
}

export default function InsightsPage() {
  return <CourseInsights />;
}
