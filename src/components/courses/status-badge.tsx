import { Badge } from '@/ui/components/badge';
import { useTranslations } from 'next-intl';
import { statusTone, type CourseStatus } from '@/lib/course-status';

/** Draft / Submitted / Published / Changes requested / Unpublished (T-CRS-06). */
export function CourseStatusBadge({
  status,
  className,
}: {
  status: CourseStatus;
  className?: string;
}) {
  const t = useTranslations('courseStatus');
  return (
    <Badge tone={statusTone(status)} className={className}>
      {t(status)}
    </Badge>
  );
}
