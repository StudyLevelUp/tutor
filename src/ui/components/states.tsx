import { CircleAlert } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

const BAR =
  'flex flex-col gap-4 rounded-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6';

/**
 * Nothing here yet. With an action it is the next thing to do, so it is a
 * yellow bar with the button at its end; without one, a quiet white bar.
 * Text is passed in already translated.
 */
export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(BAR, action ? 'bg-highlight' : 'border border-border bg-surface', className)}
    >
      <div className="flex max-w-2xl min-w-0 flex-col gap-0.5">
        <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
        {description ? (
          <p className={cn('text-ui', !action && 'text-text-muted')}>{description}</p>
        ) : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

/** Something failed to load: message plus a retry action. */
export function ErrorState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div role="alert" className={cn(BAR, 'border border-border bg-surface', className)}>
      <div className="flex min-w-0 gap-3">
        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="text-[1.0625rem] font-semibold">{title}</h2>
          {description ? <p className="text-ui text-text-muted">{description}</p> : null}
        </div>
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

/** A whole page with one message (page not found, unexpected error): larger, no box. */
export function MessagePage({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[60dvh] max-w-md flex-col justify-center gap-2 px-4 py-16">
      <h1 className="text-[1.625rem] leading-tight font-semibold tracking-[-0.02em]">{title}</h1>
      {description ? <p className="text-text-muted">{description}</p> : null}
      {action ? <div className="mt-4 flex flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}
