import { describe, expect, it } from 'vitest';
import { cn } from './utils';

describe('cn', () => {
  it('lets the last radius and shadow token win', () => {
    expect(cn('rounded-card shadow-soft', 'rounded-control shadow-raised')).toBe(
      'rounded-control shadow-raised',
    );
  });

  it('keeps unrelated classes and drops falsy ones', () => {
    expect(cn('px-4', false, undefined, 'text-primary')).toBe('px-4 text-primary');
  });
});

describe('cn with design-system scales', () => {
  it('treats text-ui as a font size, not a colour', () => {
    expect(cn('text-text md:text-base', 'md:text-ui')).toBe('text-text md:text-ui');
  });
});
