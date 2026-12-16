import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  // The idle dev badge covers the bottom-left corner; errors still show while developing.
  devIndicators: false,
  reactStrictMode: true,
  poweredByHeader: false,
};

export default withNextIntl(nextConfig);
