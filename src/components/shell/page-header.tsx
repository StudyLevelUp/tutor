import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

/** Page title with an optional description and actions on the right. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn('flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between', className)}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <h1 className="text-[1.375rem] leading-tight md:text-[1.625rem]">{title}</h1>
        {description ? <p className="text-ui text-text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

/** Standard page width and padding inside the shell. */
export function PageContainer({
  children,
  className,
  size = 'wide',
}: {
  children: ReactNode;
  className?: string;
  size?: 'narrow' | 'wide';
}) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full flex-col gap-8 px-4 py-6 md:px-8 md:pt-9 md:pb-14',
        size === 'narrow' ? 'max-w-3xl' : 'max-w-[71rem]',
        className,
      )}
    >
      {children}
    </div>
  );
}
