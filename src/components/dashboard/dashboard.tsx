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
import { CircleAlert, CircleCheck, Plus, Star } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { useEarnings } from '@/api/pricing';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { IncomeByCourseCard, IncomeCard, TopCoursesCard } from './earnings';
import { OnboardingChecklist } from './onboarding-checklist';

/** A course published this recently counts as news on the dashboard. */
const NEWLY_PUBLISHED_DAYS = 14;
const RECENT_REVIEWS = 3;

/** One cell of the stat strip: label, value, and a short line of context. */
function Stat({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 px-5 py-4">
      <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
      <dd className="flex flex-col gap-1">
        <span className="text-2xl leading-tight font-semibold tracking-tight" data-numeric>
          {value}
        </span>
        {note ? <span className="text-xs text-text-muted">{note}</span> : null}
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
    <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-border bg-surface xl:grid-cols-4 [&>*]:border-border xl:[&>*:not(:last-child)]:border-r max-xl:[&>*:nth-child(-n+2)]:border-b [&>*:nth-child(odd)]:border-r">
      <Stat
        label={t('published')}
        value={format.number(published)}
        note={t('coursesTotal', { count: courses.data.length })}
      />
      <Stat label={t('enrolments')} value={format.number(enrolments)} note={t('enrolmentsNote')} />
      <Stat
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
      <Stat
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
    </dl>
  );
}

/** A white card with a heading, used for every dashboard section. */
function Card({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-semibold">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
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
    return (
      <p className="flex items-center gap-3 text-sm">
        <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
        <span className="flex flex-col">
          <span className="font-semibold">{t('allClear')}</span>
          <span className="text-text-muted">{t('empty')}</span>
        </span>
      </p>
    );
  }

  return (
    <ul className="flex flex-col divide-y divide-border">
      {changes.map((course, index) => {
        const comment = details[index]?.data?.latestSubmission?.reviewerComment;
        return (
          <li key={course.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <CircleAlert
              aria-hidden="true"
              className="mt-0.5 size-[1.125rem] shrink-0 text-warning"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-sm font-semibold">{t('changesRequestedShort')}</p>
              <p className="truncate text-xs text-text-muted">{course.title}</p>
              {comment ? (
                <p className="mt-1 line-clamp-3 border-l-2 border-warning/50 pl-2 text-xs whitespace-pre-line text-text">
                  {comment}
                </p>
              ) : details[index]?.isPending ? (
                <Skeleton className="mt-1 h-4 w-2/3" />
              ) : null}
            </div>
            <Link
              href={routes.course(course.id)}
              className="shrink-0 text-sm font-semibold text-text underline underline-offset-4 hover:no-underline"
            >
              {t('fix')}
            </Link>
          </li>
        );
      })}
      {fresh.map((course) => (
        <li key={course.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
          <CircleCheck
            aria-hidden="true"
            className="mt-0.5 size-[1.125rem] shrink-0 text-success"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm font-semibold">{t('publishedShort')}</p>
            <p className="truncate text-xs text-text-muted">
              {course.title}
              {course.publishedAt
                ? ` · ${format.relativeTime(new Date(course.publishedAt), new Date())}`
                : null}
            </p>
          </div>
          <Link
            href={routes.course(course.id)}
            className="shrink-0 text-sm font-semibold text-text underline underline-offset-4 hover:no-underline"
          >
            {t('open')}
          </Link>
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
    return <p className="text-sm text-text-muted">{t('empty')}</p>;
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
    <ul className="flex flex-col divide-y divide-border">
      {reviews.map((review) => (
        <li key={review.id} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
          <div className="flex items-center gap-2">
            <RatingStars
              value={review.rating}
              size="sm"
              label={t('stars', { count: review.rating })}
            />
            <span className="truncate text-sm font-semibold">{review.reviewerName}</span>
            <span className="ml-auto shrink-0 text-xs text-text-muted">
              {format.dateTime(new Date(review.createdAt), { month: 'short', day: 'numeric' })}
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
    <Card id="attention-title" title={t('attention.title')}>
      {courses.data ? (
        <NeedsAttention courses={courses.data} />
      ) : (
        <Skeleton className="h-20 rounded-control" />
      )}
    </Card>
  );

  return (
    <PageContainer className="max-w-[74rem] gap-5">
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
          <Stats />
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_21.5rem]">
            {/* Phones: one column, with what needs attention first. */}
            <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
              <IncomeCard earnings={earnings} onYearChange={setYear} />
              {earnings.data ? <IncomeByCourseCard data={earnings.data} /> : null}
            </div>
            <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
              <div className="min-w-0 max-lg:-order-1">{attention}</div>
              {earnings.data ? <TopCoursesCard data={earnings.data} /> : null}
              <Card id="reviews-title" title={t('reviews.title')}>
                {courses.data ? (
                  <RecentReviews courses={courses.data} />
                ) : (
                  <Skeleton className="h-32 rounded-control" />
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
