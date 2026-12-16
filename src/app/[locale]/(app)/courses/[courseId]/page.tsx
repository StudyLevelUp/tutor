import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CourseDetailsEditor } from '@/components/courses/editor/course-details-editor';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('courseEditor');
  return { title: t('metaTitle') };
}

export default function CourseDetailsPage() {
  return <CourseDetailsEditor />;
}
