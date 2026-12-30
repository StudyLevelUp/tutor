import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** Must match --animate-dot-drive. */
const CYCLE_MS = 800;
const STEP_MS = 110;

/**
 * A 3 by 3 grid of squares. Each lights up by its column, the middle row one
 * step ahead, so the light crosses the grid as an arrow pointing right.
 */
const SQUARES = Array.from({ length: 9 }, (_, index) => {
  const column = index % 3;
  const row = Math.floor(index / 3);
  return { x: column * 6, y: row * 6, step: column + Math.abs(row - 1) };
});

/**
 * Loading indicator: a small grid of squares with a light driving through it.
 * Takes the text colour. Decorative; pair it with visible or screen-reader
 * text, or use LoadingState.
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
      {SQUARES.map(({ x, y, step }) => (
        <rect
          key={`${String(x)}-${String(y)}`}
          x={x}
          y={y}
          width={4}
          height={4}
          rx={1}
          // Seen only when the visitor asks for less motion: a still arrow.
          fillOpacity={1 - step * 0.28}
          className="animate-dot-drive"
          // Negative, so every square starts mid-cycle instead of waiting.
          style={{ animationDelay: `${String(step * STEP_MS - CYCLE_MS)}ms` }}
        />
      ))}
    </svg>
  );
}

/** The squares and a few words with a light passing over them, on one line. */
export function LoadingState({
  label,
  className,
  ...props
}: { label: string } & Omit<ComponentProps<'div'>, 'children' | 'role'>) {
  return (
    <div
      role="status"
      className={cn('inline-flex items-center gap-3 text-ui font-medium', className)}
      {...props}
    >
      <Spinner />
      <span className="animate-text-shine shine-mask">{label}</span>
    </div>
  );
}

/** Full-page loader shown while the session is restored on app start. */
export function FullPageLoader({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <LoadingState label={label} />
    </div>
  );
}
