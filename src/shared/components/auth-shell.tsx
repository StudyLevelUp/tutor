import type { ReactNode } from 'react';

/** Centred card for the log in / register / password pages. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-8 md:py-12">
      <div className="flex flex-col gap-6 rounded-card border border-border bg-surface p-5 shadow-soft sm:p-8">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle ? <p className="text-text-muted">{subtitle}</p> : null}
        </div>
        {children}
      </div>
      {footer ? <div className="text-center text-text-muted">{footer}</div> : null}
    </div>
  );
}
