import { cn } from '@/ui/lib/utils';
import { Check } from 'lucide-react';

/** A black disc with a tick when done, a half ring when started, an empty ring when not. Decorative. */
export function StatusMark({
  state,
  className,
}: {
  state: 'done' | 'part' | 'todo';
  className?: string;
}) {
  if (state === 'done') {
    return (
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary',
          className,
        )}
      >
        <Check className="size-3" strokeWidth={3} />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-5 shrink-0 rounded-full border-[1.5px] border-text-muted/60',
        state === 'part' &&
          'border-text bg-[linear-gradient(90deg,var(--color-text)_50%,transparent_50%)]',
        className,
      )}
    />
  );
}
