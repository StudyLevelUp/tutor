import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReportsPage } from '@/components/reports/reports-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('reports');
  return { title: t('metaTitle') };
}

export default function CourseReportsPage() {
  return <ReportsPage />;
}
