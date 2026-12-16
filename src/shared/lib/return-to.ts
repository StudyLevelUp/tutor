/**
 * Only same-app paths are allowed as `?returnTo=` targets: a value such as
 * `//evil.example` or `https://…` would be an open redirect.
 */
export function safeReturnTo(value: string | null | undefined, fallback = '/'): string {
  if (!value?.startsWith('/')) return fallback;
  // `//host` and `/\host` are protocol-relative URLs to another site.
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback;
  // Control characters and backslashes: browsers may treat `\` as `/`.
  // eslint-disable-next-line no-control-regex -- matching control characters is the point
  if (/[\u0000-\u001f\\]/.test(value)) return fallback;
  return value;
}

/** `/login?returnTo=…` for the given path (with its query). */
export function loginHref(returnTo: string): string {
  return `/login?returnTo=${encodeURIComponent(returnTo)}`;
}
