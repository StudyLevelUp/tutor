import { StatusDot } from '@/components/common/section';
import type { CourseStatus } from '@/lib/course-status';
import { cn } from '@/ui/lib/utils';
import { useTranslations } from 'next-intl';

const TONE = {
  DRAFT: 'ink',
  SUBMITTED: 'ink',
  CHANGES_REQUESTED: 'warning',
  PUBLISHED: 'success',
  UNPUBLISHED: 'neutral',
} as const satisfies Record<CourseStatus, string>;

/** Draft / Submitted / Changes requested / Published / Unpublished (T-CRS-06). */
export function CourseStatusBadge({
  status,
  className,
}: {
  status: CourseStatus;
  className?: string;
}) {
  const t = useTranslations('courseStatus');
  return (
    <StatusDot tone={TONE[status]} className={cn('whitespace-nowrap', className)}>
      {t(status)}
    </StatusDot>
  );
}
