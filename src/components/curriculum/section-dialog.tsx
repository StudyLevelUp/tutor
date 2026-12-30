'use client';

import type { SyllabusLabelDto, SyllabusUnitDto } from '@/api/catalog';
import { FormField } from '@/shared/components/form-field';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Input } from '@/ui/components/form-controls';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SyllabusSubunitSelect, SyllabusUnitSelect } from './syllabus-select';

const MAX_TITLE = 200;

export interface SectionValues {
  title: string;
  /** Syllabus unit (for a unit) or subunit (for a subunit) id, or null. */
  tagId: number | null;
}

function SectionForm({
  kind,
  initial,
  syllabus,
  withinUnitId,
  canRetag,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  kind: 'unit' | 'subunit' | 'lesson';
  initial: { title: string; tag: SyllabusLabelDto | null } | null;
  syllabus: SyllabusUnitDto[];
  withinUnitId: number | null;
  canRetag: boolean;
  submitLabel: string;
  onSubmit: (values: SectionValues) => Promise<boolean>;
  onCancel: () => void;
}) {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');
  const [title, setTitle] = useState(initial?.title ?? '');
  const [tag, setTag] = useState(initial?.tag ? String(initial.tag.id) : '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const trimmed = title.trim();
        if (!trimmed) {
          setError(t('titleRequired'));
          return;
        }
        setSaving(true);
        void onSubmit({ title: trimmed, tagId: tag ? Number(tag) : null }).finally(() => {
          setSaving(false);
        });
      }}
    >
      <FormField id={`${kind}-title`} label={t(`fields.${kind}Title`)} error={error ?? undefined}>
        {(field) => (
          <Input
            {...field}
            autoFocus
            value={title}
            maxLength={MAX_TITLE}
            placeholder={t(`fields.${kind}Placeholder`)}
            onChange={(event) => {
              setTitle(event.target.value);
              if (error) setError(null);
            }}
          />
        )}
      </FormField>
      {kind === 'lesson' || syllabus.length === 0 ? null : (
        <FormField
          id={`${kind}-tag`}
          label={t(`fields.${kind}Tag`)}
          optional={tc('optional')}
          hint={t(`fields.${kind}TagHint`)}
        >
          {(field) =>
            kind === 'unit' ? (
              <SyllabusUnitSelect
                {...field}
                syllabus={syllabus}
                value={tag}
                onChange={setTag}
                disabled={!canRetag}
              />
            ) : (
              <SyllabusSubunitSelect
                {...field}
                syllabus={syllabus}
                withinUnitId={withinUnitId}
                value={tag}
                onChange={setTag}
                disabled={!canRetag}
              />
            )
          }
        </FormField>
      )}
      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={saving}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * Add or edit a unit, subunit or (add only) lesson: a title and, for units
 * and subunits, an optional syllabus tag (T-STR-01, 02, 03, 05).
 */
export function SectionDialog({
  open,
  onOpenChange,
  kind,
  initial,
  syllabus,
  withinUnitId = null,
  canRetag = true,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: 'unit' | 'subunit' | 'lesson';
  /** null to add a new one. */
  initial: { title: string; tag: SyllabusLabelDto | null } | null;
  syllabus: SyllabusUnitDto[];
  withinUnitId?: number | null;
  canRetag?: boolean;
  /** Resolves true when saved; the dialog then closes. */
  onSubmit: (values: SectionValues) => Promise<boolean>;
}) {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');
  const mode = initial ? 'edit' : 'add';
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')}>
        <DialogHeader>
          <DialogTitle>{t(`dialog.${mode}.${kind}`)}</DialogTitle>
          <DialogDescription>{t(`dialog.hint.${kind}`)}</DialogDescription>
        </DialogHeader>
        {open ? (
          <SectionForm
            kind={kind}
            initial={initial}
            syllabus={syllabus}
            withinUnitId={withinUnitId}
            canRetag={canRetag}
            submitLabel={initial ? tc('save') : t(`dialog.submit.${kind}`)}
            onCancel={() => {
              onOpenChange(false);
            }}
            onSubmit={async (values) => {
              const saved = await onSubmit(values);
              if (saved) onOpenChange(false);
              return saved;
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
