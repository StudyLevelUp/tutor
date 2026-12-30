'use client';

import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { cn } from '@/ui/lib/utils';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ComponentProps, type ReactNode, useState } from 'react';

interface Step {
  href: string;
  label: string;
}

/**
 * Full-screen editor for one lesson or one quiz: a top bar with the way back
 * and the main action, settings at the left, the content in the middle. The
 * side menu is hidden (see `isFullScreenPath`). Phones: content, then settings.
 */
export function FocusFrame({
  back,
  eyebrow,
  title,
  status,
  previous,
  next,
  actions,
  aside,
  asideLabel,
  unsaved = false,
  children,
}: {
  back: Step;
  eyebrow: string;
  title: string;
  status?: ReactNode;
  previous?: Step | null;
  next?: Step | null;
  actions?: ReactNode;
  aside?: ReactNode;
  asideLabel?: string;
  /** Ask before following the links of the bar. */
  unsaved?: boolean;
  children: ReactNode;
}) {
  const t = useTranslations('focusFrame');
  const router = useRouter();
  const [leaveTo, setLeaveTo] = useState<string | null>(null);

  const guard = (href: string): ComponentProps<typeof Link>['onClick'] =>
    unsaved
      ? (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          setLeaveTo(href);
        }
      : undefined;
  const step = (target: Step | null | undefined, icon: ReactNode) =>
    target === undefined ? null : target ? (
      <Button asChild variant="outline" size="icon" className="max-md:hidden">
        <Link
          href={target.href}
          aria-label={target.label}
          title={target.label}
          onClick={guard(target.href)}
        >
          {icon}
        </Link>
      </Button>
    ) : (
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="max-md:hidden"
        disabled
        aria-hidden="true"
      >
        {icon}
      </Button>
    );

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 border-b border-border bg-surface">
        <div className="flex min-h-16 flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 md:px-6">
          <Button asChild variant="outline" size="icon">
            <Link
              href={back.href}
              aria-label={back.label}
              title={back.label}
              onClick={guard(back.href)}
            >
              <ArrowLeft aria-hidden="true" className="size-4" />
            </Link>
          </Button>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-[0.8125rem] text-text-muted">{eyebrow}</p>
            <p className="truncate text-ui font-semibold">{title}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {status ? <div className="mr-2 text-sm text-text-muted">{status}</div> : null}
            {step(previous, <ArrowLeft aria-hidden="true" className="size-4" />)}
            {step(next, <ArrowRight aria-hidden="true" className="size-4" />)}
            {actions}
          </div>
        </div>
      </header>
      <div
        className={cn(
          'flex flex-1 flex-col',
          aside && 'lg:grid lg:grid-cols-[18.5rem_minmax(0,1fr)]',
        )}
      >
        {aside ? (
          <aside
            aria-label={asideLabel}
            className="border-border bg-surface max-lg:order-2 max-lg:border-t lg:border-r"
          >
            <div className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
              {aside}
            </div>
          </aside>
        ) : null}
        <div className="mx-auto flex w-full max-w-[53rem] min-w-0 flex-col gap-9 px-4 py-6 md:px-8 md:py-10">
          {children}
        </div>
      </div>
      <ConfirmDialog
        open={leaveTo !== null}
        onOpenChange={(open) => {
          if (!open) setLeaveTo(null);
        }}
        title={t('leaveTitle')}
        description={t('leaveText')}
        confirmLabel={t('leave')}
        cancelLabel={t('stay')}
        onConfirm={() => {
          if (leaveTo) router.push(leaveTo);
        }}
      />
    </div>
  );
}

/** One group of settings in the left column. */
export function AsideGroup({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'flex flex-col gap-3 border-b border-border px-4 py-5 last:border-0 md:px-5',
        className,
      )}
    >
      <h2 className="text-ui font-semibold">{title}</h2>
      {children}
    </section>
  );
}
