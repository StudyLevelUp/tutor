import { cn } from '@/ui/lib/utils';
import type { ReactNode } from 'react';

/** A section title with a thin line running to its action (or to the edge). */
export function SectionHeading({
  id,
  title,
  description,
  actions,
  className,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <div className="flex min-h-8 flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id={id} className="text-[1.0625rem] leading-snug font-semibold">
          {title}
        </h2>
        <span aria-hidden="true" className="h-px min-w-4 flex-1 bg-border" />
        {actions ? <div className="flex max-w-full items-center gap-2">{actions}</div> : null}
      </div>
      {description ? <div className="text-ui text-text-muted">{description}</div> : null}
    </div>
  );
}

/** A part of an editor: title and hint at the left, its button at the right. */
export function EditorSection({
  id,
  title,
  description,
  actions,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
          <h2 id={id} className="scroll-mt-24 text-[1.0625rem] leading-snug font-semibold">
            {title}
          </h2>
          {description ? <div className="text-sm text-text-muted">{description}</div> : null}
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** A titled part of a page. */
export function Section({
  id,
  title,
  description,
  actions,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={cn('flex min-w-0 flex-col gap-3', className)}>
      <SectionHeading id={id} title={title} description={description} actions={actions} />
      {children}
    </section>
  );
}

/** One part of a long form: what it is about on the left, its fields on the right. */
export function FormSection({
  id,
  title,
  description,
  actions,
  className,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className={cn(
        'grid grid-cols-1 gap-x-10 gap-y-4 border-t border-border pt-7 pb-1 lg:grid-cols-[17.5rem_minmax(0,1fr)]',
        className,
      )}
    >
      <div className="flex flex-col items-start gap-1">
        <h2 id={id} className="scroll-mt-24 text-[1.0625rem] leading-snug font-semibold">
          {title}
        </h2>
        {description ? <div className="text-sm text-text-muted">{description}</div> : null}
        {actions ? <div className="mt-2 flex flex-wrap gap-2">{actions}</div> : null}
      </div>
      <div className="flex min-w-0 flex-col gap-4">{children}</div>
    </section>
  );
}

/** The one thing to do next, on highlighter yellow. At most one per page. */
export function ActionBanner({
  title,
  text,
  action,
  className,
}: {
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex flex-col gap-4 rounded-card bg-highlight px-5 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className="text-[1.0625rem] font-semibold">{title}</p>
        {text ? <div className="text-ui">{text}</div> : null}
      </div>
      {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
    </div>
  );
}

/** Joined boxes for a few key numbers: two by two on phones, one row on desktop. */
export function StatBoxes({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <dl
      className={cn(
        // 1px gaps over the line colour draw the dividers, whatever the wrapping.
        'grid grid-cols-2 gap-px overflow-hidden rounded-card border border-border bg-border lg:auto-cols-fr lg:grid-flow-col lg:grid-cols-none [&>*]:bg-surface',
        className,
      )}
    >
      {children}
    </dl>
  );
}

export function StatBox({
  label,
  value,
  note,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-4 py-4 md:px-5">
      <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
      <dd className="flex flex-col gap-1">
        <span
          className="text-xl leading-tight font-semibold tracking-tight break-words md:text-[1.375rem]"
          data-numeric
        >
          {value}
        </span>
        {note ? <span className="text-[0.8125rem] text-text-muted">{note}</span> : null}
      </dd>
    </div>
  );
}

/** Save button and "unsaved changes" at the end of a long form; stays in view. */
export function SaveBar({ status, children }: { status: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-card border border-border bg-surface px-4 py-3 md:px-5">
      <p role="status" className="text-sm text-text-muted">
        {status}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

const DOTS = {
  neutral: 'bg-text-muted',
  ink: 'bg-text',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
} as const;

/** A coloured dot and a plain word. The word always says the state too. */
export function StatusDot({
  tone,
  className,
  children,
}: {
  tone: keyof typeof DOTS;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-sm font-medium', className)}>
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', DOTS[tone])} />
      {children}
    </span>
  );
}

/** Head row of a data table. */
export const TABLE_HEAD =
  'border-b border-border bg-surface-muted text-[0.8125rem] text-text-muted [&_th]:font-normal';
