import { routing } from '@/i18n/routing';
import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';

const handleLocale = createMiddleware(routing);

/** An unprefixed path is English; /si/... is Sinhala. */
function hasLocalePrefix(pathname: string): boolean {
  return routing.locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
}

/**
 * Locale handling and security headers.
 *
 * English is the default for everyone (the browser language is ignored, see
 * routing.ts). Someone who chose Sinhala with the language switch has the
 * NEXT_LOCALE cookie, so unprefixed links take them to the Sinhala page.
 *
 * Auth is NOT checked here: the access token lives in memory in the browser,
 * so protected pages guard themselves.
 */
export default function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const saved = request.cookies.get('NEXT_LOCALE')?.value;
  const response =
    saved === 'si' && !hasLocalePrefix(pathname)
      ? NextResponse.redirect(
          new URL(`/si${pathname === '/' ? '' : pathname}${search}`, request.url),
        )
      : handleLocale(request);
  response.headers.set('X-Content-Type-Options', 'nosniff');
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return response;
}

export const config = {
  // Everything except API routes, Next internals and files with an extension.
  matcher: '/((?!api|_next|_vercel|.*\\..*).*)',
};
