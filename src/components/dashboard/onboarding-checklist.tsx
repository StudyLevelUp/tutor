'use client';

import { Link } from '@/i18n/navigation';
import { cn } from '@/ui/lib/utils';
import { BookOpen, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { useTutorCourses } from '@/api/courses';
import { profileComplete, useTutorProfile } from '@/api/profile';
import { useQualifications } from '@/api/qualifications';
import { routes } from '@/lib/routes';

/**
 * Getting started: complete the profile, add a qualification, create the
 * first course (§7.4 dashboard). Hidden once everything is done. A new tutor
 * (no courses yet) sees it with the New course button in its head.
 */
export function OnboardingChecklist({
  action,
  className,
}: {
  action?: ReactNode;
  className?: string;
}) {
  const t = useTranslations('dashboard.onboarding');
  const profile = useTutorProfile();
  const qualifications = useQualifications();
  const courses = useTutorCourses();
  if (!profile.data || !qualifications.data || !courses.data) return null;

  const steps = [
    { key: 'profile', done: profileComplete(profile.data), href: routes.profile },
    { key: 'qualification', done: qualifications.data.length > 0, href: routes.qualifications },
    { key: 'course', done: courses.data.length > 0, href: routes.newCourse },
  ] as const;
  const doneCount = steps.filter((step) => step.done).length;
  if (doneCount === steps.length) return null;
  const firstCourse = courses.data.length === 0;

  return (
    <section
      aria-labelledby="onboarding-title"
      className={cn('overflow-hidden rounded-card border border-border bg-surface', className)}
    >
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center md:px-6">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-control bg-primary-soft text-primary"
        >
          <BookOpen className="size-5" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 id="onboarding-title" className="font-semibold">
            {firstCourse ? t('firstCourseTitle') : t('title')}
          </h2>
          <p className="text-sm text-text-muted">
            {firstCourse ? t('firstCourseText') : t('subtitle')}
          </p>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="border-t border-border bg-surface-muted/60 px-5 py-4 md:px-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-semibold tracking-[0.08em] text-text-muted uppercase">
            {t('title')}
          </p>
          <p className="text-xs text-text-muted">
            {t('progress', { done: doneCount, total: steps.length })}
          </p>
        </div>
        <ol className="mt-3 grid gap-3 sm:grid-cols-3">
          {steps.map((step, index) => {
            const body = (
              <>
                <span
                  aria-hidden="true"
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-semibold',
                    step.done
                      ? 'border-success bg-success text-white'
                      : 'border-border-strong bg-surface',
                  )}
                >
                  {step.done ? <Check className="size-4" strokeWidth={3} /> : index + 1}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className={cn('text-sm font-semibold', step.done && 'text-text-muted')}>
                    {t(`stepTitles.${step.key}`)}
                    {step.done ? <span className="sr-only"> ({t('done')})</span> : null}
                  </span>
                  <span className="text-xs text-text-muted">{t(`stepTexts.${step.key}`)}</span>
                </span>
              </>
            );
            return (
              <li key={step.key}>
                {step.done ? (
                  <p className="flex gap-3 p-1">{body}</p>
                ) : (
                  <Link
                    href={step.href}
                    className="-m-0 flex gap-3 rounded-control p-1 transition-colors hover:bg-surface"
                  >
                    {body}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
