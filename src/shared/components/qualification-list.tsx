import type { PublicQualificationDto } from '@/api/qualifications';
import { brand } from '@/config/brand';
import { BadgeCheck, GraduationCap } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Qualifications with a "checked by the team" mark where verified (T-QUA-07). */
export function QualificationList({
  qualifications,
}: {
  qualifications: readonly PublicQualificationDto[];
}) {
  const t = useTranslations('tutor');
  return (
    <ul className="flex flex-col gap-3">
      {qualifications.map((item) => (
        <li key={item.id} className="flex gap-3">
          <GraduationCap aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <div className="flex flex-col">
            <span className="font-medium">
              {item.title}
              {item.fieldOfStudy ? ` · ${item.fieldOfStudy}` : ''}
            </span>
            <span className="text-sm text-text-muted">
              {t(`qualificationType.${item.qualificationType}`)} · {item.institution} ·{' '}
              {item.isCurrentlyStudying
                ? t('currentlyStudying')
                : item.endYear && item.endYear !== item.startYear
                  ? t('years', { start: item.startYear, end: item.endYear })
                  : item.startYear}
            </span>
            {item.isVerified ? (
              <span className="mt-1 inline-flex items-center gap-1 text-sm text-success">
                <BadgeCheck aria-hidden="true" className="size-4" />
                {t('verifiedQualification', { app: brand.name })}
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
