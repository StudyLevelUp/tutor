import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/**
 * PLACEHOLDER logo (an open book under a rising sun). Replace the SVG paths
 * here and in each app's `src/app/icon.svg` when the final logo is ready; the
 * product name comes from @/config/brand.
 */
export function LogoMark({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={cn('size-9 shrink-0', className)}
      {...props}
    >
      <rect width="48" height="48" rx="12" fill="#2F45C5" />
      <circle cx="24" cy="21" r="7" fill="#F0A20F" />
      <path
        d="M10 30c5-2.2 9.7-2 14 1 4.3-3 9-3.2 14-1v8c-5-2.2-9.7-2-14 1-4.3-3-9-3.2-14-1z"
        fill="#FFFFFF"
      />
      <path d="M24 31v8" stroke="#2F45C5" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

/** Mark plus product name, for headers and footers. */
export function Logo({
  name,
  className,
  tone = 'default',
}: {
  name: string;
  className?: string;
  tone?: 'default' | 'inverted';
}) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <LogoMark />
      <span
        className={cn(
          'text-xl font-bold tracking-tight',
          tone === 'inverted' ? 'text-on-primary' : 'text-text',
        )}
      >
        {name}
      </span>
    </span>
  );
}
