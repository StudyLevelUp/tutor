import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { QuizList } from '@/components/quizzes/quiz-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('quizzes');
  return { title: t('metaTitle') };
}

export default function QuizzesPage() {
  return <QuizList />;
}
