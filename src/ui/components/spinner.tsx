import { LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '../lib/utils';

/** Decorative loading indicator; pair it with visible or screen-reader text. */
export function Spinner({ className, ...props }: ComponentProps<'svg'>) {
  return (
    <LoaderCircle aria-hidden="true" className={cn('size-5 animate-spin', className)} {...props} />
  );
}

/** Full-page loader shown while the session is restored on app start. */
export function FullPageLoader({ label }: { label: string }) {
  return (
    <div role="status" className="flex min-h-dvh flex-col items-center justify-center gap-3">
      <Spinner className="size-8 text-primary" />
      <span className="text-text-muted">{label}</span>
    </div>
  );
}
