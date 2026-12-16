'use client';

import { Button } from '@/ui/components/button';
import { Input } from '@/ui/components/form-controls';
import { cn } from '@/ui/lib/utils';
import { Check, Pencil, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';

const MAX_TITLE = 200;

/**
 * A title with a Rename button that turns it into a text field in place
 * (T-STR-01..03). Enter saves, Escape cancels. `onSave` resolves true when
 * the new title was stored.
 */
export function InlineRename({
  value,
  label,
  disabled = false,
  onSave,
  children,
  className,
}: {
  value: string;
  /** What is being renamed, for the button and field labels. */
  label: string;
  disabled?: boolean;
  onSave: (title: string) => Promise<boolean>;
  /** How the title is shown when not editing (e.g. a heading or a link). */
  children: ReactNode;
  className?: string;
}) {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancel = () => {
    setEditing(false);
    setDraft(value);
    setError(null);
  };
  const save = async () => {
    const title = draft.trim();
    if (title === value) {
      cancel();
      return;
    }
    if (!title) {
      setError(t('titleRequired'));
      return;
    }
    setSaving(true);
    const saved = await onSave(title);
    setSaving(false);
    if (saved) {
      setEditing(false);
      setError(null);
    }
  };

  if (!editing) {
    return (
      <div className={cn('flex min-w-0 items-center gap-1', className)}>
        <div className="min-w-0 shrink">{children}</div>
        {disabled ? null : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 text-text-muted"
            aria-label={t('rename', { name: label })}
            onClick={() => {
              setDraft(value);
              setEditing(true);
            }}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    );
  }

  const errorId = `rename-error-${label.replace(/\W+/g, '-')}`;
  return (
    <form
      noValidate
      className={cn('flex min-w-0 flex-1 flex-col gap-1', className)}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <div className="flex items-center gap-1">
        <Input
          autoFocus
          value={draft}
          maxLength={MAX_TITLE}
          aria-label={t('renameField', { name: label })}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="min-w-0 flex-1"
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              cancel();
            }
          }}
        />
        <Button type="submit" size="icon" loading={saving} aria-label={tc('save')}>
          <Check aria-hidden="true" className="size-5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={tc('cancel')}
          disabled={saving}
          onClick={cancel}
        >
          <X aria-hidden="true" className="size-5" />
        </Button>
      </div>
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}
