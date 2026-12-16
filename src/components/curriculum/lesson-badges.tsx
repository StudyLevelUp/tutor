'use client';

import { Badge } from '@/ui/components/badge';
import { CircleAlert, CircleCheck, EyeOff, Film, Loader, PlayCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

type VideoState = 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';

/** Draft lessons are hidden from students; Ready ones show once the course is published. */
export function VisibilityBadge({ visibility }: { visibility: 'DRAFT' | 'READY' }) {
  const t = useTranslations('curriculum.visibility');
  return visibility === 'READY' ? (
    <Badge tone="success">
      <CircleCheck aria-hidden="true" className="size-3.5" />
      {t('READY')}
    </Badge>
  ) : (
    <Badge tone="neutral">
      <EyeOff aria-hidden="true" className="size-3.5" />
      {t('DRAFT')}
    </Badge>
  );
}

/** The lesson video's state, or "No video". */
export function VideoBadge({ status }: { status: string | null }) {
  const t = useTranslations('curriculum.video');
  const state = status as VideoState | null;
  switch (state) {
    case 'READY':
      return (
        <Badge tone="success">
          <Film aria-hidden="true" className="size-3.5" />
          {t('READY')}
        </Badge>
      );
    case 'FAILED':
      return (
        <Badge tone="danger">
          <CircleAlert aria-hidden="true" className="size-3.5" />
          {t('FAILED')}
        </Badge>
      );
    case 'UPLOADING':
    case 'PROCESSING':
      return (
        <Badge tone="primary">
          <Loader aria-hidden="true" className="size-3.5" />
          {t(state)}
        </Badge>
      );
    case null:
      return <Badge tone="warning">{t('none')}</Badge>;
    default:
      return null;
  }
}

export function FreePreviewBadge() {
  const t = useTranslations('curriculum');
  return (
    <Badge tone="primary">
      <PlayCircle aria-hidden="true" className="size-3.5" />
      {t('freePreview')}
    </Badge>
  );
}
