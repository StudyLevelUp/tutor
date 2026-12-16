'use client';

import type { SubjectDto } from '@/api/catalog';
import { cn } from '@/ui/lib/utils';
import { useLocale } from 'next-intl';
import { subjectName } from '../lib/format';
import { subjectVisual } from '../lib/subject-visual';

/*
 * Cover used when a course has no thumbnail of its own: a solid subject colour,
 * the subject's icon and its name. The course title sits next to the cover on
 * every card, so the cover never repeats it.
 */
export function SubjectThumbnail({
  subject,
  className,
}: {
  subject: SubjectDto;
  className?: string;
}) {
  const locale = useLocale();
  const { icon: Icon, className: tone } = subjectVisual(subject.code);
  return (
    <div
      aria-hidden="true"
      className={cn(
        '@container relative flex h-full w-full items-end overflow-hidden p-3 text-on-primary sm:p-4',
        tone,
        className,
      )}
    >
      {/* One large glyph, cropped by the edge: texture without decoration. */}
      <Icon
        className="absolute top-1/2 -right-[6%] hidden size-[62%] -translate-y-1/2 opacity-[0.14] @[13rem]:block"
        strokeWidth={1.25}
      />
      <span className="relative inline-flex items-center gap-2 text-sm font-semibold">
        <span className="inline-flex size-8 items-center justify-center rounded-control bg-white/15">
          <Icon className="size-[18px]" strokeWidth={2} />
        </span>
        {/* Small covers (lists, thumbnails) show the icon only. */}
        <span className="hidden @[13rem]:inline">{subjectName(subject, locale)}</span>
      </span>
    </div>
  );
}
