import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/** Knows the design system's own scales, so `cn('rounded-card', 'rounded-control')` merges. */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ['control', 'card', 'chip', 'inner'],
      shadow: ['soft', 'raised'],
      text: ['ui'],
    },
  },
});

/** Joins class names and resolves conflicting Tailwind utilities (last one wins). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
