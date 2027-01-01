import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const apiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, '');

const nextConfig: NextConfig = {
  // The idle dev badge covers the bottom-left corner; errors still show while developing.
  devIndicators: false,
  reactStrictMode: true,
  poweredByHeader: false,
  // Log in, refresh and log out through this app's own address, so the browser
  // accepts the cookie they set (see src/api/core/auth-url.ts).
  rewrites: () =>
    Promise.resolve(
      apiUrl
        ? [{ source: '/api/v1/auth/:path*', destination: `${apiUrl}/api/v1/auth/:path*` }]
        : [],
    ),
};

export default withNextIntl(nextConfig);
