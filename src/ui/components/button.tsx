import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';
import { Spinner } from './spinner';

export const buttonVariants = cva(
  // min-h-11 = 44px: the minimum tap target on mobile.
  'inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-control px-4 py-2 text-base font-medium whitespace-nowrap transition-colors duration-150 ease-calm disabled:pointer-events-none disabled:opacity-50 md:text-sm [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary:
          'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-hover disabled:not-aria-busy:bg-primary-soft disabled:not-aria-busy:text-text-muted disabled:not-aria-busy:opacity-100',
        /** The one next step on a screen. */
        highlight:
          'bg-highlight font-semibold text-text hover:bg-highlight-hover active:bg-highlight-hover disabled:not-aria-busy:bg-primary-soft disabled:not-aria-busy:font-medium disabled:not-aria-busy:text-text-muted disabled:not-aria-busy:opacity-100',
        secondary: 'bg-primary-soft text-primary-hover hover:bg-primary-soft/70',
        outline: 'border border-border-strong bg-surface text-text hover:bg-surface-muted',
        ghost: 'text-text hover:bg-surface-muted',
        danger: 'bg-danger text-on-primary hover:bg-danger/90',
        link: 'min-h-0 px-0 text-primary underline underline-offset-4 hover:no-underline',
      },
      size: {
        sm: 'min-h-11 px-3 text-sm md:min-h-8 md:text-sm',
        md: '',
        lg: 'min-h-12 px-6 text-lg md:min-h-12 md:text-base',
        icon: 'size-11 px-0',
      },
      fullWidth: {
        true: 'w-full',
        /** Full width on phones, natural width from the tablet breakpoint. */
        mobile: 'w-full md:w-auto',
        false: '',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md', fullWidth: false },
  },
);

export interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a link) with button styles. */
  asChild?: boolean;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  fullWidth,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size, fullWidth }), className);
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      className={classes}
      disabled={disabled === true || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="size-4" /> : null}
      {/* The label sits in an element (display: contents, so the layout is
          unchanged) because browser page translation replaces bare text
          nodes; React would then crash inserting the spinner before one. */}
      <span className="contents">{children}</span>
    </button>
  );
}
