import { safeReturnTo } from '@/shared/lib/return-to';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { LoginForm } from '@/components/auth/login-form';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('auth.login');
  return { title: t('metaTitle'), robots: { index: false } };
}

export default async function LoginPage({ searchParams }: PageProps<'/[locale]/login'>) {
  const { returnTo } = await searchParams;
  return <LoginForm returnTo={safeReturnTo(typeof returnTo === 'string' ? returnTo : null)} />;
}
