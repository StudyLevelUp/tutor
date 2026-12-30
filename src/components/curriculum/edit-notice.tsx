'use client';

import { Info, Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEditRules } from '@/components/courses/editor/course-frame';

/**
 * What the tutor can't change right now, or what will need a new review
 * (T-PUB-02, T-PUB-05). The Submitted state is already explained by the
 * course header.
 */
export function EditNotice() {
  const t = useTranslations('curriculum.notice');
  const rules = useEditRules();
  if (rules.canEdit && !rules.canRestructure) {
    return (
      <div
        role="note"
        className="flex gap-3 rounded-card border border-border bg-surface px-4 py-3.5 text-ui md:px-5"
      >
        <Lock aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>{t('published')}</p>
      </div>
    );
  }
  if (rules.restructureNeedsReview) {
    return (
      <div
        role="note"
        className="flex gap-3 rounded-card border border-border bg-surface px-4 py-3.5 text-ui md:px-5"
      >
        <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
        <p>{t('needsReview')}</p>
      </div>
    );
  }
  return null;
}
