import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { ReviewsPage } from '@/components/reviews/reviews-page';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('reviews');
  return { title: t('metaTitle') };
}

export default function CourseReviewsPage() {
  return <ReviewsPage />;
}
