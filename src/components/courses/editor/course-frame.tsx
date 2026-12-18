'use client';

import { ApiError } from '@/api/core';
import { type TutorCourseDto, useTutorCourse } from '@/api/courses';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { Lock, MessageSquareWarning, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { createContext, use, type ReactNode } from 'react';
import { NotFoundContent } from '@/components/common/not-found-content';
import { CourseStatusBadge } from '@/components/courses/status-badge';
import { editRules, type EditRules } from '@/lib/edit-rules';
import { PageContainer } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';

const CourseContext = createContext<TutorCourseDto | null>(null);

/** The course being edited; only inside <CourseFrame>. */
export function useEditedCourse(): TutorCourseDto {
  const course = use(CourseContext);
  if (!course) throw new Error('useEditedCourse must be used inside <CourseFrame>');
  return course;
}

/** What may be changed in the edited course right now (T-PUB-02, T-PUB-05). */
export function useEditRules(): EditRules {
  return editRules(useEditedCourse().status);
}

type SectionKey =
  'details' | 'pricing' | 'curriculum' | 'quizzes' | 'publish' | 'insights' | 'reviews' | 'reports';

/**
 * Sections of the course editor (§7.3 course nav). `also` is a deeper path
 * that belongs to a section.
 */
const SECTIONS: { key: SectionKey; path: string; also?: string }[] = [
  { key: 'details', path: '' },
  { key: 'pricing', path: '/pricing' },
  { key: 'curriculum', path: '/curriculum', also: '/lessons/' },
  { key: 'quizzes', path: '/quizzes', also: '/quizzes/' },
  { key: 'publish', path: '/publish' },
  { key: 'insights', path: '/insights' },
  { key: 'reviews', path: '/reviews' },
  { key: 'reports', path: '/reports' },
];

function scrollIntoTabView(node: HTMLAnchorElement | null) {
  node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function CourseNav({ courseId }: { courseId: string }) {
  const t = useTranslations('courseEditor.nav');
  const pathname = usePathname();
  return (
    <nav aria-label={t('label')} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max gap-1 border-b border-border">
        {SECTIONS.map((section) => {
          const base = routes.course(courseId);
          const href = `${base}${section.path}`;
          const active =
            pathname === href ||
            (section.also !== undefined && pathname.startsWith(`${base}${section.also}`));
          return (
            <li key={section.key}>
              <Link
                href={href}
                // On phones the tabs scroll sideways: keep the current one visible.
                ref={active ? scrollIntoTabView : undefined}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  '-mb-px inline-flex min-h-11 items-center border-b-2 px-4 font-medium transition-colors md:text-ui',
                  active
                    ? 'border-primary text-primary-hover'
                    : 'border-transparent text-text-muted hover:text-text',
                )}
              >
                {t(section.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Status notes at the top of every course page (T-PUB-02, 03, 05). */
function StatusNotice({ course }: { course: TutorCourseDto }) {
  const t = useTranslations('courseEditor.status');
  if (course.status === 'SUBMITTED') {
    return (
      <div
        role="status"
        className="flex gap-3 rounded-card bg-primary-soft px-4 py-3 text-primary-hover"
      >
        <Lock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>{t('submitted')}</p>
      </div>
    );
  }
  if (course.status === 'CHANGES_REQUESTED') {
    const comment = course.latestSubmission?.reviewerComment;
    return (
      <div
        role="status"
        className="flex gap-3 rounded-card border border-warning/40 bg-warning-soft/60 px-4 py-3"
      >
        <MessageSquareWarning aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-warning" />
        <div className="flex flex-col gap-1">
          <p className="font-semibold text-warning">{t('changesRequested')}</p>
          {comment ? <blockquote className="whitespace-pre-line">{comment}</blockquote> : null}
        </div>
      </div>
    );
  }
  if ((course.status === 'PUBLISHED' || course.status === 'UNPUBLISHED') && course.requiresReview) {
    return (
      <div
        role="status"
        className="flex gap-3 rounded-card bg-accent-soft px-4 py-3 text-accent-dark"
      >
        <RefreshCcw aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>{t(course.status === 'PUBLISHED' ? 'needsReReview' : 'unpublishedNeedsReview')}</p>
      </div>
    );
  }
  return null;
}

/** Loads the course once for every editor section and shows its header. */
export function CourseFrame({ courseId, children }: { courseId: string; children: ReactNode }) {
  const t = useTranslations('courseEditor');
  const tc = useTranslations('common');
  const course = useTutorCourse(courseId);

  if (!/^\d+$/.test(courseId)) return <NotFoundContent />;
  if (course.isPending) {
    return (
      <PageContainer>
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </PageContainer>
    );
  }
  if (course.isError) {
    if (course.error instanceof ApiError && course.error.status === 404) return <NotFoundContent />;
    return (
      <PageContainer>
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void course.refetch()}>{tc('retry')}</Button>}
        />
      </PageContainer>
    );
  }

  return (
    <CourseContext value={course.data}>
      <PageContainer>
        <div className="flex flex-col gap-2">
          <CourseStatusBadge status={course.data.status} className="self-start" />
          <h1 className="text-2xl font-bold md:text-3xl">{course.data.title}</h1>
        </div>
        <StatusNotice course={course.data} />
        <CourseNav courseId={courseId} />
        {children}
      </PageContainer>
    </CourseContext>
  );
}
