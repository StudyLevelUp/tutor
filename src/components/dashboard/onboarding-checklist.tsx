'use client';

import { Link } from '@/i18n/navigation';
import { ProgressBar } from '@/ui/components/progress-bar';
import { cn } from '@/ui/lib/utils';
import { ArrowRight, CircleCheck, Circle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useTutorCourses } from '@/api/courses';
import { profileComplete, useTutorProfile } from '@/api/profile';
import { useQualifications } from '@/api/qualifications';
import { routes } from '@/lib/routes';

/**
 * Getting started: complete the profile, add a qualification, create the
 * first course (§7.4 dashboard). Hidden once everything is done.
 */
export function OnboardingChecklist({ className }: { className?: string }) {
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

  return (
    <section
      aria-labelledby="onboarding-title"
      className={cn(
        'flex flex-col gap-4 rounded-card border border-border bg-surface p-5',
        className,
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 id="onboarding-title" className="text-lg font-semibold">
          {t('title')}
        </h2>
        <p className="text-text-muted">{t('subtitle')}</p>
      </div>
      <ProgressBar
        value={(doneCount / steps.length) * 100}
        label={t('progress', { done: doneCount, total: steps.length })}
      />
      <ol className="flex flex-col gap-2">
        {steps.map((step) => (
          <li key={step.key}>
            {step.done ? (
              <p className="flex min-h-11 items-center gap-3 px-3 text-text-muted line-through">
                <CircleCheck aria-hidden="true" className="size-5 text-success" />
                <span>
                  {t(`steps.${step.key}`)}
                  <span className="sr-only"> ({t('done')})</span>
                </span>
              </p>
            ) : (
              <Link
                href={step.href}
                className="flex min-h-11 items-center gap-3 rounded-control border border-border bg-surface px-3 font-medium transition-colors hover:border-border-strong hover:bg-surface-muted"
              >
                <Circle aria-hidden="true" className="size-5 text-text-muted" />
                <span className="flex-1">{t(`steps.${step.key}`)}</span>
                <ArrowRight aria-hidden="true" className="size-4 text-primary" />
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
