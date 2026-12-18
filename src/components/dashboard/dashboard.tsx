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
import { useQueries } from '@tanstack/react-query';
import { MessageSquareWarning, Plus, Sparkles } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { EarningsOverview } from './earnings';
import { OnboardingChecklist } from './onboarding-checklist';

/** A course published this recently counts as news on the dashboard. */
const NEWLY_PUBLISHED_DAYS = 14;
const RECENT_REVIEWS = 5;

/** One cell of the stat strip: label over value, no ornament. */
function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-5 py-4">
      <dt className="text-sm text-text-muted">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight" data-numeric>
        {value}
      </dd>
    </div>
  );
}

function Stats() {
  const t = useTranslations('dashboard.stats');
  const format = useFormatter();
  const courses = useTutorCourses();
  const insights = useCourseSummaries();

  if (insights.isPending || courses.isPending) {
    return <Skeleton className="h-[5.5rem] rounded-card" />;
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
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-border bg-surface xl:grid-cols-4 [&>*]:border-border xl:[&>*:not(:last-child)]:border-r max-xl:[&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r">
      <Stat label={t('published')} value={format.number(published)} />
      <Stat label={t('enrolments')} value={format.number(enrolments)} />
      <Stat label={t('completions')} value={format.number(completions)} />
      <Stat
        label={t('rating')}
        value={
          average === null ? (
            <span className="text-base font-medium text-text-muted">{t('noRatings')}</span>
          ) : (
            format.number(average, { maximumFractionDigits: 1, minimumFractionDigits: 1 })
          )
        }
      />
    </dl>
  );
}

/** Changes requested (with the team's comment) and newly published courses (T-PUB-03). */
function NeedsAttention({ courses }: { courses: TutorCourseSummaryDto[] }) {
  const t = useTranslations('dashboard.attention');
  const format = useFormatter();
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
    return <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">{t('empty')}</p>;
  }

  return (
    <ul className="flex flex-col gap-3">
      {changes.map((course, index) => {
        const comment = details[index]?.data?.latestSubmission?.reviewerComment;
        return (
          <li
            key={course.id}
            className="flex flex-col gap-3 rounded-card border border-warning/40 bg-warning-soft/40 p-4 sm:flex-row sm:items-start"
          >
            <MessageSquareWarning aria-hidden="true" className="size-6 shrink-0 text-warning" />
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="font-semibold">{t('changesRequested', { title: course.title })}</p>
              {comment ? (
                <blockquote className="border-l-4 border-warning/50 pl-3 whitespace-pre-line text-text">
                  {comment}
                </blockquote>
              ) : details[index]?.isPending ? (
                <Skeleton className="h-5 w-2/3" />
              ) : null}
            </div>
            <Button asChild variant="outline" size="sm" className="self-start">
              <Link href={routes.course(course.id)}>{t('fix')}</Link>
            </Button>
          </li>
        );
      })}
      {fresh.map((course) => (
        <li
          key={course.id}
          className="flex flex-col gap-3 rounded-card border border-success/40 bg-success-soft/40 p-4 sm:flex-row sm:items-center"
        >
          <Sparkles aria-hidden="true" className="size-6 shrink-0 text-success" />
          <p className="flex-1">
            <span className="font-semibold">{t('published', { title: course.title })}</span>{' '}
            <span className="text-text-muted">
              {course.publishedAt
                ? format.relativeTime(new Date(course.publishedAt), new Date())
                : null}
            </span>
          </p>
          <Button asChild variant="ghost" size="sm" className="self-start sm:self-auto">
            <Link href={routes.course(course.id)}>{t('open')}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}

/** The newest reviews across published courses (T-INS-01). */
function RecentReviews({ courses }: { courses: TutorCourseSummaryDto[] }) {
  const t = useTranslations('dashboard.reviews');
  const format = useFormatter();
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
    return <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">{t('empty')}</p>;
  }
  if (results.some((result) => result.isPending)) {
    return <Skeleton className="h-32 rounded-card" />;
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
    <ul className="flex flex-col gap-3">
      {reviews.map((review) => (
        <li
          key={review.id}
          className="flex flex-col gap-2 rounded-card border border-border bg-surface p-4"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <RatingStars
              value={review.rating}
              size="sm"
              label={t('stars', { count: review.rating })}
            />
            <span className="font-medium">{review.reviewerName}</span>
            <span className="text-sm text-text-muted">
              {format.dateTime(new Date(review.createdAt), { dateStyle: 'medium' })}
            </span>
          </div>
          <p className="text-sm text-text-muted">{review.courseTitle}</p>
          {review.comment ? <p className="whitespace-pre-line">{review.comment}</p> : null}
        </li>
      ))}
    </ul>
  );
}

/** Tutor home (T-INS-02, T-PUB-03). */
export function Dashboard() {
  const t = useTranslations('dashboard');
  const tc = useTranslations('common');
  const { user } = useAuth();
  const courses = useTutorCourses();
  const name = firstName(user);

  return (
    <PageContainer>
      <PageHeader
        title={name ? t('greeting', { name }) : t('title')}
        description={t('subtitle')}
        actions={
          <Button asChild>
            <Link href={routes.newCourse}>
              <Plus aria-hidden="true" className="size-5" />
              {t('newCourse')}
            </Link>
          </Button>
        }
      />
      <OnboardingChecklist />
      <Stats />
      <EarningsOverview />
      {courses.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void courses.refetch()}>{tc('retry')}</Button>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <section aria-labelledby="attention-title" className="flex flex-col gap-3">
            <h2 id="attention-title" className="text-xl font-semibold">
              {t('attention.title')}
            </h2>
            {courses.data ? (
              <NeedsAttention courses={courses.data} />
            ) : (
              <Skeleton className="h-32 rounded-card" />
            )}
          </section>
          <section aria-labelledby="reviews-title" className="flex flex-col gap-3">
            <h2 id="reviews-title" className="text-xl font-semibold">
              {t('reviews.title')}
            </h2>
            {courses.data ? (
              <RecentReviews courses={courses.data} />
            ) : (
              <Skeleton className="h-32 rounded-card" />
            )}
          </section>
        </div>
      )}
      {courses.data?.length ? (
        <div className="flex justify-center">
          <Button asChild variant="outline">
            <Link href={routes.courses}>{t('allCourses')}</Link>
          </Button>
        </div>
      ) : null}
    </PageContainer>
  );
}
