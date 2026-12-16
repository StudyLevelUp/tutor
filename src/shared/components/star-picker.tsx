'use client';

import { cn } from '@/ui/lib/utils';
import { Star } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

/** 1-5 stars as a radio group: arrow keys move, Space/Enter or a tap picks. */
export function StarPicker({
  value,
  onChange,
  invalid = false,
  name = 'rating',
  label,
  size = 'lg',
}: {
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
  /** Radio group name; unique per form. */
  name?: string;
  /** Accessible name of the group; defaults to "Your rating". */
  label?: string;
  size?: 'md' | 'lg';
}) {
  const t = useTranslations('review');
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <div
      role="radiogroup"
      aria-label={label ?? t('rating')}
      aria-invalid={invalid || undefined}
      className="flex gap-1"
      onMouseLeave={() => {
        setHover(0);
      }}
    >
      {[1, 2, 3, 4, 5].map((stars) => (
        <label
          key={stars}
          onMouseEnter={() => {
            setHover(stars);
          }}
          className="cursor-pointer rounded-full p-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
        >
          <input
            type="radio"
            name={name}
            value={stars}
            checked={value === stars}
            onChange={() => {
              onChange(stars);
            }}
            className="sr-only"
            aria-label={t('star', { count: stars })}
          />
          <Star
            aria-hidden="true"
            fill="currentColor"
            className={cn(
              size === 'lg' ? 'size-10' : 'size-8',
              'transition-colors',
              stars <= shown ? 'text-accent' : 'text-border',
            )}
          />
        </label>
      ))}
    </div>
  );
}
