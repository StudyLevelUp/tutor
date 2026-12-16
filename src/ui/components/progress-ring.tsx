import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

/**
 * Circular progress (0-100) with content in the middle, e.g. a quiz score
 * or course completion. `label` names it for screen readers.
 */
export function ProgressRing({
  value,
  label,
  size = 160,
  tone = 'primary',
  children,
  className,
}: {
  value: number;
  label: string;
  size?: number;
  /** `accent` for celebrations; never red for a low score. */
  tone?: 'primary' | 'accent';
  children?: ReactNode;
  className?: string;
}) {
  const percent = Math.min(100, Math.max(0, Math.round(value)));
  const stroke = Math.max(8, Math.round(size / 14));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn('relative inline-grid place-items-center', className)}
      style={{ width: size, height: size }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="-rotate-90"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-primary-soft"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
          className={cn(
            'transition-[stroke-dashoffset] duration-700 ease-calm motion-reduce:transition-none',
            tone === 'accent' ? 'stroke-accent' : 'stroke-primary',
          )}
        />
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center text-center"
      >
        {children}
      </div>
    </div>
  );
}
