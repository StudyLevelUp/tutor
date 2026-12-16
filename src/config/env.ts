import { z } from 'zod';

/**
 * Public (browser-visible) environment of both apps. Next.js inlines
 * `process.env.NEXT_PUBLIC_*` at build time only when each variable is
 * referenced by its full name, so the app passes them in explicitly:
 *
 *   publicEnv({
 *     NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
 *     ...
 *   })
 */
const publicEnvSchema = z.object({
  /** Base URL of the NestJS API, without `/api/v1` (e.g. http://localhost:3000). */
  NEXT_PUBLIC_API_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
  /** Public URL of this app (Open Graph links, share links). */
  NEXT_PUBLIC_APP_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
  /** Run against MSW mock handlers instead of the API (tests, demos). */
  NEXT_PUBLIC_ENABLE_MOCKS: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

export type PublicEnv = z.output<typeof publicEnvSchema>;
export type PublicEnvInput = Record<keyof z.input<typeof publicEnvSchema>, string | undefined>;

/** Validates the public environment and fails fast with every problem listed. */
export function publicEnv(raw: PublicEnvInput): PublicEnv {
  const result = publicEnvSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid public environment configuration:\n${details}`);
  }
  return result.data;
}
