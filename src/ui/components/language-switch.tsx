'use client';

import { Languages } from 'lucide-react';
import { cn } from '../lib/utils';

export interface LanguageOption {
  value: string;
  /** Name of the language in that language ("සිංහල", "English"). */
  label: string;
}

/**
 * Two-way language toggle (Sinhala / English). Presentational: the app wires
 * `onChange` to its router (next-intl) and to the saved profile preference.
 */
export function LanguageSwitch({
  options,
  value,
  onChange,
  label,
  className,
  disabled,
}: {
  options: readonly LanguageOption[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name of the group, in the current language. */
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex items-center gap-0.5 rounded-control border border-border bg-surface p-0.5',
        className,
      )}
    >
      <Languages aria-hidden="true" className="ml-1.5 hidden size-4 text-text-muted sm:block" />
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            lang={option.value}
            aria-pressed={active}
            disabled={disabled}
            onClick={() => {
              if (!active) onChange(option.value);
            }}
            className={cn(
              'min-h-9 rounded-[6px] px-2.5 text-sm font-medium transition-colors duration-150',
              active ? 'bg-surface-muted text-text' : 'text-text-muted hover:text-text',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
