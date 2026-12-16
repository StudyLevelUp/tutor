'use client';

import type { SyllabusLabelDto, SyllabusUnitDto } from '@/api/catalog';
import { syllabusTitle } from '@/shared/lib/format';
import { Select } from '@/ui/components/form-controls';
import { useLocale, useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';

type SelectProps = Omit<ComponentProps<'select'>, 'value' | 'onChange' | 'children'> & {
  syllabus: SyllabusUnitDto[];
  /** '' for no tag. */
  value: string;
  onChange: (value: string) => void;
};

/** Pick a syllabus unit for a course unit (T-STR-05). */
export function SyllabusUnitSelect({ syllabus, value, onChange, ...props }: SelectProps) {
  const t = useTranslations('curriculum');
  const locale = useLocale();
  return (
    <Select
      {...props}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    >
      <option value="">{t('noTag')}</option>
      {syllabus.map((unit) => (
        <option key={unit.id} value={String(unit.id)}>
          {t('syllabusUnitOption', { number: unit.unitNumber, title: syllabusTitle(unit, locale) })}
        </option>
      ))}
    </Select>
  );
}

/**
 * Pick a syllabus subunit (topic) for a subunit, chapter or past-paper
 * question, grouped by syllabus unit. `withinUnitId` limits it to one unit
 * (a subunit inside a tagged unit).
 */
export function SyllabusSubunitSelect({
  syllabus,
  value,
  onChange,
  withinUnitId = null,
  ...props
}: SelectProps & { withinUnitId?: number | null }) {
  const t = useTranslations('curriculum');
  const locale = useLocale();
  const units = syllabus.filter((unit) => withinUnitId === null || unit.id === withinUnitId);
  return (
    <Select
      {...props}
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    >
      <option value="">{t('noTag')}</option>
      {units.map((unit) => (
        <optgroup
          key={unit.id}
          label={t('syllabusUnitOption', {
            number: unit.unitNumber,
            title: syllabusTitle(unit, locale),
          })}
        >
          {unit.subunits.map((subunit) => (
            <option key={subunit.id} value={String(subunit.id)}>
              {`${subunit.code} · ${syllabusTitle(subunit, locale)}`}
            </option>
          ))}
        </optgroup>
      ))}
    </Select>
  );
}

/** "3.2 · Newton's laws" for a tag shown in a list. */
export function SyllabusTag({ label }: { label: SyllabusLabelDto }) {
  const locale = useLocale();
  return (
    <span className="inline-block max-w-full self-start truncate rounded-chip border border-border px-1.5 py-px text-xs text-text-muted">
      {`${label.code} · ${syllabusTitle(label, locale)}`}
    </span>
  );
}
