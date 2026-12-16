import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { QuizBuilder } from '@/components/quizzes/quiz-builder';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quizBuilder');
  return { title: t('metaTitle') };
}

export default async function QuizPage({
  params,
}: PageProps<'/[locale]/courses/[courseId]/quizzes/[quizId]'>) {
  const { quizId } = await params;
  return <QuizBuilder quizId={quizId} />;
}
