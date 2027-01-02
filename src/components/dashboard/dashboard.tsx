'use client';

import { useAuth } from '@/api/auth';
import { type TutorCourseSummaryDto, useCoursesApi, useTutorCourses } from '@/api/courses';
import { queryKeys } from '@/api/query-keys';
import { type TutorReviewDto, useReviewsApi } from '@/api/reviews';
import { useCourseSummaries } from '@/api/insights';
import { firstName } from '@/shared/lib/user';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { RatingStars } from '@/ui/components/rating';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { useQueries } from '@tanstack/react-query';
import { Check, CircleCheck, Pencil, Plus, Star } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { useEarnings } from '@/api/pricing';
import { Section, StatBox, StatBoxes } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { IncomeByCourseCard, IncomeCard, TopCoursesCard } from './earnings';
import { OnboardingChecklist } from './onboarding-checklist';
import { useDayAgo } from '@/lib/use-day-ago';
import { useDateFormat } from '@/lib/use-date-format';

/** A course published this recently counts as news on the dashboard. */
const NEWLY_PUBLISHED_DAYS = 14;
const RECENT_REVIEWS = 3;

function Stats() {
  const t = useTranslations('dashboard.stats');
  const format = useFormatter();
  const courses = useTutorCourses();
  const insights = useCourseSummaries();

  if (insights.isPending || courses.isPending) {
    return <Skeleton className="h-[6.5rem] rounded-card" />;
  }
  if (insights.isError || courses.isError) return null;

  const published = courses.data.filter((course) => course.status === 'PUBLISHED').length;
  const enrolments = insights.data.reduce((sum, row) => sum + row.enrolments.total, 0);
  const completions = insights.data.reduce((sum, row) => sum + row.enrolments.completed, 0);
  const ratingCount = insights.data.reduce((sum, row) => sum + row.rating.count, 0);
  const average =
    ratingCount === 0
      ? null
      : insights.data.reduce((sum, row) => sum + row.rating.average * row.rating.count, 0) /
        ratingCount;

  return (
    <StatBoxes>
      <StatBox
        label={t('published')}
        value={format.number(published)}
        note={t('coursesTotal', { count: courses.data.length })}
      />
      <StatBox
        label={t('enrolments')}
        value={format.number(enrolments)}
        note={t('enrolmentsNote')}
      />
      <StatBox
        label={t('completions')}
        value={format.number(completions)}
        note={
          enrolments > 0
            ? t('completionsNote', {
                share: format.number(completions / enrolments, {
                  style: 'percent',
                  maximumFractionDigits: 0,
                }),
              })
            : undefined
        }
      />
      <StatBox
        label={t('rating')}
        value={
          average === null ? (
            <span className="text-base font-medium text-text-muted">{t('noRatings')}</span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              {format.number(average, { maximumFractionDigits: 1, minimumFractionDigits: 1 })}
              <Star aria-hidden="true" className="size-4 fill-accent text-accent" />
            </span>
          )
        }
        note={ratingCount > 0 ? t('ratingNote', { count: ratingCount }) : undefined}
      />
    </StatBoxes>
  );
}

/** One thing to look at: icon, what happened, and the button that opens it. */
function AttentionRow({
  icon,
  title,
  highlighted = false,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  highlighted?: boolean;
  action: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-border bg-surface px-4 py-4 sm:flex-row sm:items-center md:px-5">
      <div className="flex min-w-0 flex-1 items-center gap-4">
        <span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full',
            highlighted ? 'bg-highlight' : 'bg-surface-muted',
          )}
        >
          {icon}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="text-ui font-semibold break-words">{title}</p>
          <div className="text-sm text-text-muted">{children}</div>
        </div>
      </div>
      {action}
    </li>
  );
}

/** Changes requested (with the team's comment) and newly published courses (T-PUB-03). */
function NeedsAttention({ courses }: { courses: TutorCourseSummaryDto[] }) {
  const t = useTranslations('dashboard.attention');
  const dayAgo = useDayAgo();
  const coursesApi = useCoursesApi();
  const changes = courses.filter((course) => course.status === 'CHANGES_REQUESTED');
  // eslint-disable-next-line react-hooks/purity -- "recent" is relative to now, re-evaluated on every load
  const since = Date.now() - NEWLY_PUBLISHED_DAYS * 24 * 60 * 60 * 1000;
  const fresh = courses.filter(
    (course) =>
      course.status === 'PUBLISHED' &&
      course.publishedAt !== null &&
      new Date(course.publishedAt).getTime() >= since,
  );
  const details = useQueries({
    queries: changes.map((course) => ({
      queryKey: queryKeys.course(course.id),
      queryFn: () => coursesApi.get(course.id),
    })),
  });

  if (changes.length === 0 && fresh.length === 0) {
    return (
      <p className="flex items-center gap-3 rounded-card border border-border bg-surface px-4 py-4 text-sm md:px-5">
        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
        <span className="flex flex-col">
          <span className="font-semibold">{t('allClear')}</span>
          <span className="text-text-muted">{t('empty')}</span>
        </span>
      </p>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {changes.map((course, index) => {
        const comment = details[index]?.data?.latestSubmission?.reviewerComment;
        return (
          <AttentionRow
            key={course.id}
            icon={<Pencil aria-hidden="true" className="size-4" />}
            // One yellow mark per page: the first course to fix.
            highlighted={index === 0}
            title={`${t('changesRequestedShort')}: ${course.title}`}
            action={
              <Button asChild variant={index === 0 ? 'primary' : 'outline'} fullWidth="mobile">
                <Link href={routes.course(course.id)}>{t('fix')}</Link>
              </Button>
            }
          >
            {comment ? (
              <span className="line-clamp-3 whitespace-pre-line">{comment}</span>
            ) : details[index]?.isPending ? (
              <Skeleton className="h-4 w-2/3" />
            ) : null}
          </AttentionRow>
        );
      })}
      {fresh.map((course) => (
        <AttentionRow
          key={course.id}
          icon={<Check aria-hidden="true" className="size-4" />}
          title={`${t('publishedShort')}: ${course.title}`}
          action={
            <Button asChild variant="outline" fullWidth="mobile">
              <Link href={routes.course(course.id)}>{t('open')}</Link>
            </Button>
          }
        >
          {course.publishedAt ? dayAgo(course.publishedAt) : null}
        </AttentionRow>
      ))}
    </ul>
  );
}

/** The newest reviews across published courses (T-INS-01). */
function RecentReviews({ courses }: { courses: TutorCourseSummaryDto[] }) {
  const t = useTranslations('dashboard.reviews');
  const formatDate = useDateFormat();
  const reviewsApi = useReviewsApi();
  const rated = courses.filter((course) => course.ratingCount > 0);
  const results = useQueries({
    queries: rated.map((course) => ({
      queryKey: [...queryKeys.courseReviews(course.id), 'recent'],
      queryFn: () => reviewsApi.list(course.id, { page: 1, pageSize: RECENT_REVIEWS }),
      staleTime: 0,
    })),
  });

  if (rated.length === 0) {
    return (
      <p className="rounded-card border border-border bg-surface p-5 text-sm text-text-muted">
        {t('empty')}
      </p>
    );
  }
  if (results.some((result) => result.isPending)) {
    return <Skeleton className="h-32 rounded-control" />;
  }
  const reviews: (TutorReviewDto & { courseTitle: string })[] = rated
    .flatMap((course, index) =>
      (results[index]?.data?.items ?? []).map((review) => ({
        ...review,
        courseTitle: course.title,
      })),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, RECENT_REVIEWS);

  return (
    <ul className="flex flex-col divide-y divide-border rounded-card border border-border bg-surface px-5">
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1 py-4">
          <div className="flex items-center gap-2">
            <RatingStars
              value={review.rating}
              size="sm"
              label={t('stars', { count: review.rating })}
            />
            <span className="truncate text-sm font-semibold">{review.reviewerName}</span>
            <span className="ml-auto shrink-0 text-xs text-text-muted">
              {formatDate(review.createdAt, { month: 'short', day: 'numeric' })}
            </span>
          </div>
          {review.comment ? (
            <p className="line-clamp-2 text-sm whitespace-pre-line">{review.comment}</p>
          ) : null}
          <p className="truncate text-xs text-text-muted">{review.courseTitle}</p>
        </li>
      ))}
    </ul>
  );
}

/** "Good morning" / "Good afternoon" / "Good evening", from the device clock. */
function useGreetingKey(): 'morning' | 'afternoon' | 'evening' {
  const [hour] = useState(() => new Date().getHours());
  return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
}

/** Tutor home (T-INS-02, T-PUB-03). */
export function Dashboard() {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const { user } = useAuth();
  const courses = useTutorCourses();
  const name = firstName(user);
  const greeting = useGreetingKey();
  const [year, setYear] = useState<number | null>(null);
  const earnings = useEarnings(year);
  const hasCourses = (courses.data?.length ?? 0) > 0;

  const newCourse = (
    <Button asChild>
      <Link href={routes.newCourse}>
        <Plus aria-hidden="true" className="size-5" />
        {t('newCourse')}
      </Link>
    </Button>
  );
  const attention = (
    <Section id="attention-title" title={t('attention.title')}>
      {courses.data ? (
        <NeedsAttention courses={courses.data} />
      ) : (
        <Skeleton className="h-20 rounded-control" />
      )}
    </Section>
  );

  return (
    <PageContainer>
      <PageHeader
        title={name ? t(`greeting.${greeting}`, { name }) : t('title')}
        description={t('subtitle')}
        actions={courses.data && !hasCourses ? null : newCourse}
        className="sm:items-end"
      />
      {courses.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void courses.refetch()}>{tc('retry')}</Button>}
        />
      ) : courses.data && !hasCourses ? (
        // A new tutor: the getting-started steps and nothing to measure yet.
        <>
          <OnboardingChecklist action={newCourse} />
          {attention}
        </>
      ) : (
        <>
          <OnboardingChecklist />
          {attention}
          <IncomeCard earnings={earnings} onYearChange={setYear} />
          {earnings.data ? <IncomeByCourseCard data={earnings.data} /> : null}
          <Section id="stats-title" title={t('stats.title')}>
            <Stats />
          </Section>
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2">
            {earnings.data ? <TopCoursesCard data={earnings.data} /> : null}
            <Section id="reviews-title" title={t('reviews.title')}>
              {courses.data ? (
                <RecentReviews courses={courses.data} />
              ) : (
                <Skeleton className="h-32 rounded-card" />
              )}
            </Section>
          </div>
        </>
      )}
    </PageContainer>
  );
}
