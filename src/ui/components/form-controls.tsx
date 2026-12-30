import { Label as LabelPrimitive } from 'radix-ui';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../lib/utils';

const controlBase =
  'w-full rounded-control border border-border-strong bg-surface px-3 text-base text-text md:text-sm transition-colors duration-150 placeholder:text-text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary/30 disabled:cursor-not-allowed disabled:bg-surface-muted aria-invalid:border-danger';

/** Text input. 16px text, so iOS Safari does not zoom in on focus. */
export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return <input type={type} className={cn(controlBase, 'min-h-11 py-2', className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return <textarea className={cn(controlBase, 'min-h-24 py-2', className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn('text-sm font-medium text-text select-none', className)}
      {...props}
    />
  );
}

/** Helper or error text under a field; give it an id and point aria-describedby at it. */
export function FieldMessage({
  className,
  tone = 'muted',
  ...props
}: ComponentProps<'p'> & { tone?: 'muted' | 'error' }) {
  return (
    <p
      className={cn('text-sm', tone === 'error' ? 'text-danger' : 'text-text-muted', className)}
      {...(tone === 'error' ? { role: 'alert' } : {})}
      {...props}
    />
  );
}

/** Native select: the phone's own picker is the easiest to use on mobile. */
export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn(
        controlBase,
        'min-h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23151513%22%20stroke-width%3D%222%22%3E%3Cpath%20d%3D%22m6%209%206%206%206-6%22/%3E%3C/svg%3E")] bg-[length:1.25rem] bg-[right_0.75rem_center] bg-no-repeat py-2 pr-10',
        className,
      )}
      {...props}
    />
  );
}

/** Native checkbox, 20px, in the brand colour. Wrap it with its label text. */
export function Checkbox({ className, ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  return (
    <input
      type="checkbox"
      className={cn('size-5 shrink-0 cursor-pointer rounded accent-primary', className)}
      {...props}
    />
  );
}

/** One choice of a radio group: a black dot, the label and a short hint. */
export function RadioOption({
  label,
  hint,
  className,
  ...props
}: Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode; hint?: ReactNode }) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-start gap-3 text-ui has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-70',
        className,
      )}
    >
      <input type="radio" className="ui-radio mt-[0.1875rem]" {...props} />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-medium">{label}</span>
        {hint ? <span className="text-sm text-text-muted">{hint}</span> : null}
      </span>
    </label>
  );
}
