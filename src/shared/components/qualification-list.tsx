import type { PublicQualificationDto } from '@/api/qualifications';
import { BadgeCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Qualifications with a "checked by the team" mark where verified (T-QUA-07). */
export function QualificationList({
  qualifications,
}: {
  qualifications: readonly PublicQualificationDto[];
}) {
  const t = useTranslations('tutor');
  const mixed = qualifications.some((item) => !item.isVerified);
  return (
    <ul className="divide-y divide-border border-y border-border">
      {qualifications.map((item) => (
        <li key={item.id} className="py-3.5">
          <p className="text-ui leading-snug font-semibold">
            {/* "BSc in Mathematics" already says the field. */}
            {item.fieldOfStudy && !item.title.includes(item.fieldOfStudy)
              ? `${item.title}, ${item.fieldOfStudy}`
              : item.title}
          </p>
          <p className="text-sm text-text-muted">{item.institution}</p>
          <p className="text-sm text-text-muted">
            {[
              t(`qualificationType.${item.qualificationType}`),
              item.isCurrentlyStudying
                ? t('currentlyStudying')
                : item.endYear && item.endYear !== item.startYear
                  ? t('years', { start: item.startYear, end: item.endYear })
                  : item.startYear,
            ].join(', ')}
          </p>
          {/* Said once above the list when it is true of every line. */}
          {mixed && item.isVerified ? (
            <p className="mt-0.5 inline-flex items-center gap-1 text-sm">
              <BadgeCheck aria-hidden="true" className="size-4" />
              {t('checked')}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
