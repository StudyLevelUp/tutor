import type { SubjectDto } from '@/api/catalog';
import { cn } from '@/ui/lib/utils';
import Image from 'next/image';
import { SubjectThumbnail } from './subject-thumbnail';

/**
 * 16:9 course image. Thumbnails are short-lived signed URLs, so they are not
 * run through the Next.js image optimiser (its cache keys on the URL); a CDN
 * with stable URLs replaces this when video moves to Cloudflare.
 */
export function CourseThumbnail({
  url,
  subject,
  seed,
  sizes,
  priority = false,
  className,
}: {
  url: string | null;
  subject: Pick<SubjectDto, 'code'> | null;
  /** The course id: picks one of the subject's drawings. */
  seed?: string | number;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('relative aspect-video overflow-hidden bg-surface-muted', className)}>
      {url ? (
        <Image
          src={url}
          alt=""
          fill
          sizes={sizes}
          preload={priority}
          unoptimized
          className="object-cover"
        />
      ) : (
        <SubjectThumbnail subject={subject} seed={seed} />
      )}
    </div>
  );
}
