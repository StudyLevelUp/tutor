import type { ReactNode } from 'react';
import { cn } from '../lib/utils';
import { BookSunriseIllustration, CloudIllustration } from './illustrations';

/**
 * Friendly empty state: illustration, title, text, an optional motivational
 * quote and an action. Text is passed in already translated.
 */
export function EmptyState({
  title,
  description,
  quote,
  action,
  illustration = <BookSunriseIllustration />,
  className,
}: {
  title: string;
  description?: string;
  quote?: string | null;
  action?: ReactNode;
  illustration?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      {illustration}
      <h2 className="text-xl font-semibold">{title}</h2>
      {description ? <p className="max-w-md text-text-muted">{description}</p> : null}
      {quote ? (
        <blockquote className="max-w-md rounded-control bg-accent-soft px-4 py-2 text-accent-dark italic">
          {quote}
        </blockquote>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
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
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-10 text-center',
        className,
      )}
    >
      <CloudIllustration />
      <h2 className="text-xl font-semibold">{title}</h2>
      {description ? <p className="max-w-md text-text-muted">{description}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
