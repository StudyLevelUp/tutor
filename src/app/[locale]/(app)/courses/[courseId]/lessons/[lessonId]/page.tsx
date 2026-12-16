import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LessonEditor } from '@/components/lessons/lesson-editor';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('lessonEditor');
  return { title: t('metaTitle') };
}

export default async function LessonPage({
  params,
}: PageProps<'/[locale]/courses/[courseId]/lessons/[lessonId]'>) {
  const { lessonId } = await params;
  return <LessonEditor lessonId={lessonId} />;
}
