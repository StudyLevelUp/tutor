import { Badge } from '@/ui/components/badge';
import { cn } from '@/ui/lib/utils';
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
    <Badge
      tone={statusTone(status)}
      className={cn(
        'gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap',
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {t(status)}
    </Badge>
  );
}
