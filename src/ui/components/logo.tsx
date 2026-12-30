import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** The lowercase "e": the bar, then the bowl, open at the lower right. */
export const LETTER_E = 'M13.5 25H35a11 11 0 1 0-2.6 7.1';

/**
 * The eLearner mark: a lowercase e on a black tile, with a highlighter-yellow spark.
 * Keep it in step with `src/app/icon.svg`; the product name comes from @/config/brand.
 */
export function LogoMark({
  className,
  tone = 'default',
  ...props
}: ComponentProps<'svg'> & { tone?: 'default' | 'inverted' }) {
  const tile = tone === 'inverted' ? '#FFFFFF' : '#151513';
  const ink = tone === 'inverted' ? '#151513' : '#FFFFFF';
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn('size-9 shrink-0', className)}
      {...props}
    >
      <rect width="48" height="48" rx="12" fill={tile} />
      <path
        d={LETTER_E}
        stroke={ink}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <circle cx="38" cy="10.5" r="3.6" fill="#FFD21F" />
    </svg>
  );
}

/** Mark plus product name (with the .lk of the web address), for headers and footers. */
export function Logo({
  name,
  domainSuffix = '.lk',
  className,
  tone = 'default',
}: {
  name: string;
  domainSuffix?: string;
  className?: string;
  tone?: 'default' | 'inverted';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark tone={tone} />
      <span
        className={cn(
          // Very small phones show the mark alone; the link keeps the name.
          'text-xl font-semibold tracking-[-0.02em] max-[379px]:sr-only',
          tone === 'inverted' ? 'text-on-primary' : 'text-text',
        )}
      >
        {name}
        {domainSuffix ? (
          <span
            className={cn(
              // Phones keep the header row for its buttons: name alone there.
              'font-normal max-sm:hidden',
              tone === 'inverted' ? 'text-on-primary/70' : 'text-text-muted',
            )}
          >
            {domainSuffix}
          </span>
        ) : null}
      </span>
    </span>
  );
}
