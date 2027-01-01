const AUTH_PATH = '/api/v1/auth/';

/** The part of a host that owns cookies: "api.elearner.lk" and "elearner.lk" share one. */
function site(hostname: string): string {
  return /^[\d.]+$/.test(hostname) ? hostname : hostname.split('.').slice(-2).join('.');
}

/**
 * Where to send a log in, refresh or log out. They set and read the refresh
 * cookie, and browsers such as Safari, and private windows, refuse cookies from
 * another site. While the API lives on another site than the app, these calls
 * go to the app's own address, which passes them on (rewrites in
 * next.config.ts), so the cookie belongs to the app. Once both share a domain
 * they go straight to the API.
 */
export function authUrl(
  url: string,
  page: { hostname: string; origin: string } | undefined = typeof window === 'undefined'
    ? undefined
    : window.location,
): string {
  if (!page) return url;
  const target = new URL(url, page.origin);
  if (!target.pathname.startsWith(AUTH_PATH)) return url;
  if (site(target.hostname) === site(page.hostname)) return url;
  return `${page.origin}${target.pathname}${target.search}`;
}
