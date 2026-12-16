import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { Noto_Sans, Noto_Sans_Sinhala } from 'next/font/google';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { env } from '@/env';
import '../globals.css';

// Latin and Sinhala faces; globals.css puts both in the font stack.
const notoSans = Noto_Sans({
  subsets: ['latin'],
  variable: '--font-noto-sans',
  display: 'swap',
});
const notoSansSinhala = Noto_Sans_Sinhala({
  subsets: ['sinhala'],
  variable: '--font-noto-sinhala',
  display: 'swap',
});

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const locale = await rootLocale();
  const tagline = locale === 'en' ? brand.tagline.en : brand.tagline.si;
  return {
    metadataBase: new URL(env.NEXT_PUBLIC_APP_URL),
    title: { default: brand.apps.tutor, template: `%s · ${brand.apps.tutor}` },
    description: tagline,
    applicationName: brand.apps.tutor,
  };
}

export const viewport: Viewport = {
  themeColor: brand.themeColor,
  width: 'device-width',
  initialScale: 1,
};

export default async function LocaleLayout({ children }: { children: ReactNode }) {
  const locale = await rootLocale();
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale} className={`${notoSans.variable} ${notoSansSinhala.variable}`}>
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
