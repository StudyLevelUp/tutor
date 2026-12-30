import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** The outer squares of a 3 by 3 grid, in the order the light travels. */
const PATH = [
  [0, 0],
  [6, 0],
  [12, 0],
  [12, 6],
  [12, 12],
  [6, 12],
  [0, 12],
  [0, 6],
] as const;

/**
 * Loading indicator: a small grid of squares with a light running round it.
 * Takes the text colour. Decorative; pair it with visible or screen-reader text.
 */
export function Spinner({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="currentColor"
      aria-hidden="true"
      className={cn('size-5', className)}
      {...props}
    >
      <rect x={6} y={6} width={4} height={4} rx={1} fillOpacity={0.15} />
      {PATH.map(([x, y], index) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width={4}
          height={4}
          rx={1}
          // Seen only when the visitor asks for less motion: a still, fading trail.
          fillOpacity={(index + 1) / PATH.length}
          className="animate-dot-trail"
          // Negative, so every square starts mid-cycle instead of waiting.
          style={{ animationDelay: `${(index - PATH.length) * 125}ms` }}
        />
      ))}
    </svg>
  );
}

/** Full-page loader shown while the session is restored on app start. */
export function FullPageLoader({ label }: { label: string }) {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <Spinner className="size-8 text-primary" />
      <span className="text-text-muted">{label}</span>
    </div>
  );
}
