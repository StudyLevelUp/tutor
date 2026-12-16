'use client';

import type { CourseCardDto } from '@/api/catalog';
import { usePublicPreview } from '@/api/profile';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { TutorProfileView } from '@/shared/components/tutor-profile-view';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { ArrowLeft, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { routes } from '@/lib/routes';

/** Published courses as plain cards: in the preview they don't link to the Student App. */
function PreviewCourses({ courses }: { courses: CourseCardDto[] }) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {courses.map((course) => (
        <li
          key={course.id}
          className="overflow-hidden rounded-card border border-border bg-surface"
        >
          <CourseThumbnail
            url={course.thumbnailUrl}
            subject={course.subject}
            sizes="(min-width: 640px) 50vw, 100vw"
          />
          <p className="p-4 font-semibold">{course.title}</p>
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
          className="mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-4 py-8"
          role="status"
          aria-label={tc('loading')}
        >
          <Skeleton className="h-36 rounded-card" />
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
