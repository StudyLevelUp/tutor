import { brand } from '@/config/brand';
import { routing } from '@/i18n/routing';
import type { Metadata, Viewport } from 'next';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { Geist, Geist_Mono } from 'next/font/google';
import localFont from 'next/font/local';
import { notFound } from 'next/navigation';
import { locale as rootLocale } from 'next/root-params';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers';
import { env } from '@/env';
import '../globals.css';

// Latin and Sinhala faces; globals.css puts both in the font stack.
const geist = Geist({
  subsets: ['latin'],
  variable: '--font-geist',
  display: 'swap',
});
const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-geist-mono',
  display: 'swap',
  // Only time codes and numbers use it: it loads where it is needed, after the text.
  preload: false,
});
// Half the size of the Google Fonts file: see src/ui/fonts/README.md.
const notoSansSinhala = localFont({
  src: '../../ui/fonts/noto-sans-sinhala.woff2',
  weight: '400 700',
  variable: '--font-noto-sinhala',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value: 'U+964-965, U+D81-DF4, U+1CF2, U+200C-200D, U+25CC, U+111E1-111F4',
    },
  ],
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
    // The app has its own English and Sinhala. A browser translating the page
    // rewrites text under React and crashes the next update (removeChild).
    <html
      lang={locale}
      translate="no"
      className={`${geist.variable} ${geistMono.variable} ${notoSansSinhala.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <Providers>{children}</Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
