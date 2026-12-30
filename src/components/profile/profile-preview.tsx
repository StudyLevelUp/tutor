'use client';

import type { CourseCardDto } from '@/api/catalog';
import { useCoursePricing } from '@/api/pricing';
import { usePublicPreview } from '@/api/profile';
import { Duration } from '@/components/common/duration';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { TutorProfileView } from '@/shared/components/tutor-profile-view';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { ArrowLeft, Eye, Star } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { routes } from '@/lib/routes';

/** What students pay, as on the Student App's card. */
function CardPrice({ courseId }: { courseId: string }) {
  const t = useTranslations();
  const format = useFormatter();
  const pricing = useCoursePricing(courseId).data;
  if (!pricing) return null;
  const money = (amount: number) =>
    format.number(amount, {
      style: 'currency',
      currency: pricing.currency,
      maximumFractionDigits: 0,
    });
  return (
    <span className="shrink-0 text-right font-semibold" data-numeric>
      {pricing.isFree || pricing.effectivePrice === 0 ? (
        t('common.free')
      ) : (
        <>
          {pricing.effectivePrice < pricing.amount ? (
            <s className="mr-1.5 font-normal text-text-muted">
              <span className="sr-only">{t('course.wasPrice')} </span>
              {money(pricing.amount)}
            </s>
          ) : null}
          {money(pricing.effectivePrice)}
        </>
      )}
    </span>
  );
}

/** The Student App's course card, without its link: students' pages are in the other app. */
function PreviewCard({ course }: { course: CourseCardDto }) {
  const t = useTranslations('courseCard');
  const tm = useTranslations('medium');
  const format = useFormatter();
  const rating = format.number(course.averageRating, { maximumFractionDigits: 1 });
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface">
      <CourseThumbnail
        url={course.thumbnailUrl}
        subject={course.subject}
        seed={course.id}
        sizes="(min-width: 640px) 50vw, 100vw"
      />
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-3.5">
        <h3 className="line-clamp-2 text-base leading-snug font-semibold">{course.title}</h3>
        {course.shortDescription ? (
          <p className="line-clamp-2 text-sm text-text-muted">{course.shortDescription}</p>
        ) : null}
        <p className="mt-2 text-sm">
          <span className="block truncate font-medium">{course.tutor.displayName}</span>
          <span className="block text-text-muted">
            {[
              course.targetExamYear ? t('examYear', { year: course.targetExamYear }) : null,
              tm(course.medium),
            ]
              .filter(Boolean)
              .join(', ')}
          </span>
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
          {course.ratingCount > 0 ? (
            <span
              role="img"
              aria-label={`${t('rating', { rating })} ${t('ratingCount', { count: course.ratingCount })}`}
              className="inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Star aria-hidden="true" className="size-3.5" fill="currentColor" />
              <span className="font-semibold" data-numeric>
                {rating}
              </span>
              <span className="text-text-muted">
                {t('ratingCount', { count: course.ratingCount })}
              </span>
            </span>
          ) : null}
          <span className="text-text-muted">
            {t('lessons', { count: course.lessonCount })}
            {course.totalDurationSeconds > 0 ? (
              <>
                {', '}
                <Duration seconds={course.totalDurationSeconds} />
              </>
            ) : null}
          </span>
        </div>
        <CardPrice courseId={course.id} />
      </div>
    </article>
  );
}

function PreviewCourses({ courses }: { courses: CourseCardDto[] }) {
  return (
    <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      {courses.map((course) => (
        <li key={course.id} className="min-w-0">
          <PreviewCard course={course} />
        </li>
      ))}
    </ul>
  );
}

/** T-PRO-04: exactly what students see, rendered with the Student App's component. */
export function ProfilePreview() {
  const t = useTranslations('tutorProfile');
  const tc = useTranslations('common');
  const preview = usePublicPreview();

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b border-border bg-accent-soft px-4 py-3 text-accent-dark sm:flex-row sm:items-center md:px-8">
        <p className="flex flex-1 items-center gap-2 font-medium">
          <Eye aria-hidden="true" className="size-5 shrink-0" />
          {t('previewNotice')}
        </p>
        <Button asChild variant="outline" size="sm" className="self-start sm:self-auto">
          <Link href={routes.profile}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            {t('backToEdit')}
          </Link>
        </Button>
      </div>
      {preview.isPending ? (
        <div
          className="mx-auto flex w-full max-w-[1408px] flex-col gap-6 px-4 py-8 md:px-8"
          role="status"
          aria-label={tc('loading')}
        >
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      ) : preview.isError ? (
        <div className="px-4 py-8">
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void preview.refetch()}>{tc('retry')}</Button>}
          />
        </div>
      ) : (
        <TutorProfileView
          tutor={preview.data}
          courses={<PreviewCourses courses={preview.data.courses} />}
        />
      )}
    </div>
  );
}
