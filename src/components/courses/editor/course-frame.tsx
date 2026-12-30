'use client';

import { ApiError } from '@/api/core';
import { type TutorCourseDto, useTutorCourse } from '@/api/courses';
import { Link, usePathname } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { ChevronLeft, CircleAlert, Lock, RefreshCcw, Send, Users } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { createContext, Fragment, use, type ReactNode } from 'react';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { subjectName } from '@/shared/lib/format';
import { NotFoundContent } from '@/components/common/not-found-content';
import { CourseStatusBadge } from '@/components/courses/status-badge';
import { editRules, type EditRules } from '@/lib/edit-rules';
import { PageContainer } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { useMoney } from '@/lib/use-money';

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
const SECTIONS: { key: SectionKey; path: string; also?: string; group: 'build' | 'results' }[] = [
  { key: 'details', path: '', group: 'build' },
  { key: 'pricing', path: '/pricing', group: 'build' },
  { key: 'curriculum', path: '/curriculum', also: '/lessons/', group: 'build' },
  { key: 'quizzes', path: '/quizzes', also: '/quizzes/', group: 'build' },
  { key: 'publish', path: '/publish', group: 'build' },
  { key: 'insights', path: '/insights', group: 'results' },
  { key: 'reviews', path: '/reviews', group: 'results' },
  { key: 'reports', path: '/reports', group: 'results' },
];

function scrollIntoTabView(node: HTMLAnchorElement | null) {
  node?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function CourseNav({ course }: { course: TutorCourseDto }) {
  const t = useTranslations('courseEditor.nav');
  const format = useFormatter();
  const pathname = usePathname();
  const base = routes.course(course.id);
  const counts: Partial<Record<SectionKey, number>> = {
    curriculum: course.lessonCount,
    reviews: course.ratingCount,
  };
  return (
    <nav aria-label={t('label')} className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
      <ul className="flex min-w-max items-center border-b border-border">
        {SECTIONS.map((section, index) => {
          const href = `${base}${section.path}`;
          const active =
            pathname === href ||
            (section.also !== undefined && pathname.startsWith(`${base}${section.also}`));
          const count = counts[section.key] ?? 0;
          // Building the course, then its results: a thin divider between.
          const groupStart = index > 0 && SECTIONS[index - 1]?.group !== section.group;
          return (
            <Fragment key={section.key}>
              {groupStart ? (
                <li aria-hidden="true" className="mx-2 h-5 w-px bg-border-strong" />
              ) : null}
              <li>
                <Link
                  href={href}
                  // On phones the tabs scroll sideways: keep the current one visible.
                  ref={active ? scrollIntoTabView : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    '-mb-px inline-flex min-h-11 items-center gap-1.5 border-b-2 px-3 text-ui whitespace-nowrap transition-colors',
                    active
                      ? 'border-primary font-semibold text-primary'
                      : 'border-transparent font-medium text-text-muted hover:text-text',
                  )}
                >
                  {t(section.key)}
                  {count > 0 ? (
                    <span className="rounded-full bg-surface-muted px-1.5 text-xs leading-[1.125rem] font-medium text-text-muted tabular-nums">
                      {format.number(count)}
                    </span>
                  ) : null}
                </Link>
              </li>
            </Fragment>
          );
        })}
      </ul>
    </nav>
  );
}

/** One notice style: an icon, a short title, the text and (if any) the reviewer's comment. */
function Notice({
  tone,
  icon,
  title,
  children,
}: {
  tone: 'primary' | 'warning';
  icon: ReactNode;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      className={cn(
        'flex gap-3 rounded-card border px-4 py-3.5',
        tone === 'primary'
          ? 'border-primary/15 bg-primary-soft [&>svg]:text-primary'
          : 'border-warning/25 bg-warning-soft/70 [&>svg]:text-warning',
      )}
    >
      {icon}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={cn('font-semibold', tone === 'primary' ? 'text-primary' : 'text-warning')}>
          {title}
        </p>
        {children}
      </div>
    </div>
  );
}

/** Status notes at the top of every course page (T-PUB-02, 03, 05). */
function StatusNotice({ course }: { course: TutorCourseDto }) {
  const t = useTranslations('courseEditor.status');
  const format = useFormatter();
  const iconClass = 'mt-0.5 size-5 shrink-0';
  if (course.status === 'SUBMITTED') {
    return (
      <Notice
        tone="primary"
        icon={<Lock aria-hidden="true" className={iconClass} />}
        title={t('submittedTitle')}
      >
        <p>{t('submitted')}</p>
      </Notice>
    );
  }
  if (course.status === 'CHANGES_REQUESTED') {
    const submission = course.latestSubmission;
    const comment = submission?.reviewerComment;
    return (
      <Notice
        tone="warning"
        icon={<CircleAlert aria-hidden="true" className={iconClass} />}
        title={t('changesRequested')}
      >
        <p>{t('changesRequestedText')}</p>
        {comment ? (
          <figure className="mt-2 rounded-control border border-warning/25 bg-surface px-3.5 py-2.5">
            <blockquote className="whitespace-pre-line">{comment}</blockquote>
            {submission.decidedAt ? (
              <figcaption className="mt-1 text-sm text-text-muted">
                {t('reviewer', {
                  date: format.dateTime(new Date(submission.decidedAt), { dateStyle: 'medium' }),
                })}
              </figcaption>
            ) : null}
          </figure>
        ) : null}
      </Notice>
    );
  }
  if ((course.status === 'PUBLISHED' || course.status === 'UNPUBLISHED') && course.requiresReview) {
    const published = course.status === 'PUBLISHED';
    return (
      <Notice
        tone="primary"
        icon={<RefreshCcw aria-hidden="true" className={iconClass} />}
        title={t(published ? 'needsReReviewTitle' : 'unpublishedNeedsReviewTitle')}
      >
        <p>{t(published ? 'needsReReview' : 'unpublishedNeedsReview')}</p>
      </Notice>
    );
  }
  return null;
}

/** The next step for this course: submit it, or see how students are doing. */
function HeaderAction({ course }: { course: TutorCourseDto }) {
  const t = useTranslations('courseEditor.header');
  if (course.status === 'DRAFT' || course.status === 'CHANGES_REQUESTED') {
    return (
      <Button asChild fullWidth="mobile">
        <Link href={routes.publish(course.id)}>
          <Send aria-hidden="true" className="size-4" />
          {t(course.status === 'DRAFT' ? 'submit' : 'submitAgain')}
        </Link>
      </Button>
    );
  }
  if (course.status === 'PUBLISHED' || course.status === 'UNPUBLISHED') {
    return (
      <Button asChild variant="outline" fullWidth="mobile">
        <Link href={routes.insights(course.id)}>
          <Users aria-hidden="true" className="size-4" />
          {t('students')}
        </Link>
      </Button>
    );
  }
  return null;
}

/** Picture, status, title and one line of facts, with the next step on the right. */
function CourseHeader({ course }: { course: TutorCourseDto }) {
  const t = useTranslations();
  const locale = useLocale();
  const money = useMoney();
  const facts = [
    subjectName(course.subject, locale),
    course.targetExamYear ? t('courseCard.examYear', { year: course.targetExamYear }) : null,
    t(`medium.${course.medium}`),
    t('courses.list.lessons', { count: course.lessonCount }),
    course.price > 0 ? money(course.price) : t('courses.list.free'),
  ].filter(Boolean);
  return (
    <div className="flex flex-col gap-4">
      <Link
        href={routes.courses}
        className="-my-1 inline-flex min-h-9 items-center gap-1 self-start text-text-muted hover:text-text lg:hidden"
      >
        <ChevronLeft aria-hidden="true" className="size-4" />
        {t('courseEditor.header.backToCourses')}
      </Link>
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:gap-5">
        <div className="flex min-w-0 flex-1 items-start gap-4 md:items-center">
          <CourseThumbnail
            url={course.thumbnailUrl}
            subject={course.subject}
            sizes="(min-width: 768px) 112px, 64px"
            className="w-16 shrink-0 rounded-[0.5rem] md:w-28 md:rounded-control"
          />
          <div className="flex min-w-0 flex-col items-start gap-1.5">
            <CourseStatusBadge status={course.status} />
            <h1 className="text-xl leading-snug font-semibold tracking-[-0.02em] md:text-[1.625rem]">
              {course.title}
            </h1>
            <p className="text-sm text-text-muted">{facts.join(' · ')}</p>
          </div>
        </div>
        <HeaderAction course={course} />
      </div>
    </div>
  );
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
      <PageContainer className="gap-5">
        <CourseHeader course={course.data} />
        <StatusNotice course={course.data} />
        <CourseNav course={course.data} />
        {children}
      </PageContainer>
    </CourseContext>
  );
}
