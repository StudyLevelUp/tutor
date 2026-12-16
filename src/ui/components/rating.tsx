import { Star } from 'lucide-react';
import { cn } from '../lib/utils';

/**
 * Read-only star rating. `label` is the accessible text in the current
 * language (e.g. "4.5 out of 5"); the stars themselves are decorative.
 */
export function RatingStars({
  value,
  label,
  className,
  size = 'md',
}: {
  value: number;
  label: string;
  className?: string;
  size?: 'sm' | 'md';
}) {
  const iconSize = size === 'sm' ? 'size-4' : 'size-5';
  return (
    <span role="img" aria-label={label} className={cn('inline-flex items-center', className)}>
      {[1, 2, 3, 4, 5].map((position) => {
        // 0..1 of this star that is filled, rounded to the nearest half.
        const fill = Math.min(1, Math.max(0, Math.round((value - position + 1) * 2) / 2));
        return (
          <span key={position} className={cn('relative', iconSize)} aria-hidden="true">
            <Star className={cn('absolute inset-0 text-border', iconSize)} fill="currentColor" />
            {fill > 0 ? (
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star className={cn('text-accent', iconSize)} fill="currentColor" />
              </span>
            ) : null}
          </span>
        );
      })}
    </span>
  );
}

/** "5 ★ ▇▇▇▇▇▇ 12" rows, 5 stars first. */
export function RatingBreakdown({
  distribution,
  total,
  rowLabel,
  className,
}: {
  distribution: readonly { stars: number; count: number }[];
  total: number;
  /** Accessible text for one row, e.g. "5 stars: 12 reviews". */
  rowLabel: (stars: number, count: number) => string;
  className?: string;
}) {
  return (
    <ul className={cn('flex flex-col gap-1.5', className)}>
      {distribution.map(({ stars, count }) => {
        const percent = total > 0 ? Math.round((count / total) * 100) : 0;
        return (
          <li
            key={stars}
            aria-label={rowLabel(stars, count)}
            className="flex items-center gap-2 text-sm"
          >
            <span aria-hidden="true" className="inline-flex w-8 items-center gap-0.5 tabular-nums">
              {stars}
              <Star className="size-3.5 text-accent" fill="currentColor" />
            </span>
            <span
              aria-hidden="true"
              className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted"
            >
              <span
                className="block h-full rounded-full bg-accent"
                style={{ width: `${percent}%` }}
              />
            </span>
            <span aria-hidden="true" className="w-8 text-right text-text-muted tabular-nums">
              {count}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
