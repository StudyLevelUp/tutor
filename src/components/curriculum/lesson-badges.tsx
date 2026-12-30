import { StatusDot } from '@/components/common/section';
import { useTranslations } from 'next-intl';

type VideoState = 'UPLOADING' | 'PROCESSING' | 'READY' | 'FAILED';

/** Draft lessons are hidden from students; Ready ones show once the course is published. */
export function LessonVisibility({ visibility }: { visibility: 'DRAFT' | 'READY' }) {
  const t = useTranslations('curriculum.visibility');
  return (
    <StatusDot
      tone={visibility === 'READY' ? 'ink' : 'neutral'}
      className="font-normal whitespace-nowrap"
    >
      {t(visibility)}
    </StatusDot>
  );
}

/** The lesson video's state, or "No video". */
export function LessonVideoState({ status }: { status: string | null }) {
  const t = useTranslations('curriculum.video');
  const state = status as VideoState | null;
  if (state === 'FAILED') return <span className="text-danger">{t('FAILED')}</span>;
  return <span>{state ? t(state) : t('none')}</span>;
}
