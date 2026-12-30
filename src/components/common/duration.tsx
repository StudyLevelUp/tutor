import { useTranslations } from 'next-intl';
import { splitDuration } from '@/shared/lib/format';

/** "2h 15m" / "පැය 2 මිනි. 15" for a total number of seconds. */
export function Duration({ seconds }: { seconds: number }) {
  const t = useTranslations('duration');
  const { hours, minutes } = splitDuration(seconds);
  if (hours === 0) return t('minutes', { minutes });
  if (minutes === 0) return t('hours', { hours });
  return t('hoursMinutes', { hours, minutes });
}
