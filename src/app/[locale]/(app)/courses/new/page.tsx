import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CreateCourse } from '@/components/courses/create-course';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('courses.create');
  return { title: t('title') };
}

export default function NewCoursePage() {
  return <CreateCourse />;
}
