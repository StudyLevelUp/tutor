import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CourseList } from '@/components/courses/course-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('courses.list');
  return { title: t('title') };
}

export default function CoursesPage() {
  return <CourseList />;
}
