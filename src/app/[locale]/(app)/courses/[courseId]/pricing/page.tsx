import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { CoursePricing } from '@/components/pricing/course-pricing';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('pricing.course');
  return { title: t('metaTitle') };
}

export default function PricingPage() {
  return <CoursePricing />;
}
