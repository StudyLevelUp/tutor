import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';
import type { CourseStatus } from '@/lib/course-status';

const DOT: Record<CourseStatus, string> = {
  DRAFT: 'bg-text',
  SUBMITTED: 'bg-text',
  CHANGES_REQUESTED: 'bg-warning',
  PUBLISHED: 'bg-success',
  UNPUBLISHED: 'bg-text-muted',
};

/** A coloured dot and the status name: Draft / Submitted / Published / Changes requested / Unpublished (T-CRS-06). */
export function CourseStatusBadge({
  status,
  className,
}: {
  status: CourseStatus;
  className?: string;
}) {
  const t = useTranslations('courseStatus');
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap',
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-2 rounded-full', DOT[status])} />
      {t(status)}
    </span>
  );
}
