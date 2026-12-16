import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** Placeholder block shown while content loads. Hidden from screen readers. */
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      aria-hidden="true"
      className={cn('animate-pulse rounded-control bg-surface-muted', className)}
      {...props}
    />
  );
}
