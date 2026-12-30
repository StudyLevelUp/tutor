'use client';

import {
  type TutorAttachmentDto,
  type TutorLessonDto,
  type UpdateAttachmentDto,
  useLessonsApi,
  useStoreLesson,
} from '@/api/lessons';
import { useRunAction } from '@/lib/use-run-action';
import { FormField } from '@/shared/components/form-field';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Input, Select } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { FileText, MoreVertical, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { EditorSection } from '@/components/common/section';
import { SortableList } from '@/components/common/sortable-list';
import { useEditRules, useEditedCourse } from '@/components/courses/editor/course-frame';
import { FILE_RULES } from '@/lib/files';
import { useFileCheck } from '@/lib/use-file-message';
import { useDialogTarget } from '@/lib/use-dialog-target';

const MAX_FILES = 20;
const MAX_NAME = 200;
export const ATTACHMENT_KINDS = ['NOTES', 'QUESTION_DOCUMENT', 'FORMULA_SHEET', 'OTHER'] as const;
type Kind = (typeof ATTACHMENT_KINDS)[number];

/** "Unit 3 notes.pdf" → "Unit 3 notes". */
function nameFromFile(file: File): string {
  return file.name.replace(/\.pdf$/i, '').slice(0, MAX_NAME);
}

/** Name and type of a file: before uploading a new one, or to change them later. */
function FileDialog({
  open,
  onOpenChange,
  file,
  attachment,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** A new file to upload, or null when editing `attachment`. */
  file: File | null;
  attachment: TutorAttachmentDto | null;
  onSubmit: (values: { displayName: string; kind: Kind }) => Promise<boolean>;
}) {
  const t = useTranslations('lessonEditor.files');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')}>
        <DialogHeader>
          <DialogTitle>{attachment ? t('editTitle') : t('addTitle')}</DialogTitle>
          <DialogDescription>
            {file ? t('addHint', { file: file.name }) : t('editHint')}
          </DialogDescription>
        </DialogHeader>
        {open ? (
          <FileForm
            key={attachment?.id ?? file?.name ?? 'new'}
            initialName={attachment?.displayName ?? (file ? nameFromFile(file) : '')}
            initialKind={attachment?.kind ?? 'NOTES'}
            submitLabel={attachment ? tc('save') : t('upload')}
            onCancel={() => {
              onOpenChange(false);
            }}
            onSubmit={async (values) => {
              const saved = await onSubmit(values);
              if (saved) onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function FileForm({
  initialName,
  initialKind,
  submitLabel,
  onCancel,
  onSubmit,
}: {
  initialName: string;
  initialKind: Kind;
  submitLabel: string;
  onCancel: () => void;
  onSubmit: (values: { displayName: string; kind: Kind }) => Promise<void>;
}) {
  const t = useTranslations('lessonEditor.files');
  const tc = useTranslations('common');
  const [name, setName] = useState(initialName);
  const [kind, setKind] = useState<Kind>(initialKind);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  return (
    <form
      noValidate
      className="mt-4 flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!name.trim()) {
          setError(t('nameRequired'));
          return;
        }
        setSaving(true);
        void onSubmit({ displayName: name.trim(), kind }).finally(() => {
          setSaving(false);
        });
      }}
    >
      <FormField id="file-name" label={t('name')} hint={t('nameHint')} error={error ?? undefined}>
        {(field) => (
          <Input
            {...field}
            autoFocus
            value={name}
            maxLength={MAX_NAME}
            onChange={(event) => {
              setName(event.target.value);
              setError(null);
            }}
          />
        )}
      </FormField>
      <FormField id="file-kind" label={t('kind')}>
        {(field) => (
          <Select
            {...field}
            value={kind}
            onChange={(event) => {
              setKind(event.target.value as Kind);
            }}
          >
            {ATTACHMENT_KINDS.map((option) => (
              <option key={option} value={option}>
                {t(`kinds.${option}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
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

function FileRow({
  attachment,
  canEdit,
  canDelete,
  onEdit,
  onReplace,
  onDelete,
}: {
  attachment: TutorAttachmentDto;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: () => void;
  onReplace: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('lessonEditor.files');
  const format = useFormatter();
  return (
    <div className="flex items-center gap-3 rounded-card border border-border bg-surface py-2 pr-2 pl-4">
      <FileText aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <a
          href={attachment.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="truncate text-ui font-semibold text-text underline underline-offset-4 hover:no-underline"
        >
          {attachment.displayName}
        </a>
        <div className="flex flex-wrap items-center gap-2 text-sm text-text-muted">
          <span>{t(`kinds.${attachment.kind}`)}</span>
          <span className="truncate">{attachment.fileName}</span>
          <span>
            {attachment.sizeBytes < 1024 * 1024
              ? t('sizeKb', {
                  size: format.number(Math.max(1, Math.round(attachment.sizeBytes / 1024))),
                })
              : t('size', {
                  size: format.number(attachment.sizeBytes / (1024 * 1024), {
                    maximumFractionDigits: 1,
                  }),
                })}
          </span>
        </div>
      </div>
      {canEdit || canDelete ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={t('actions', { name: attachment.displayName })}
            className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted"
          >
            <MoreVertical aria-hidden="true" className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {canEdit ? (
              <>
                <DropdownMenuItem onSelect={onEdit}>
                  <Pencil aria-hidden="true" />
                  {t('edit')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={onReplace}>
                  <Upload aria-hidden="true" />
                  {t('replace')}
                </DropdownMenuItem>
              </>
            ) : null}
            {canDelete ? (
              <DropdownMenuItem onSelect={onDelete} className="text-danger">
                <Trash2 aria-hidden="true" />
                {t('delete')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}

/** Lesson files: PDFs with add, rename, replace, reorder and delete (T-VID-07). */
export function FilesSection({ lesson }: { lesson: TutorLessonDto }) {
  const t = useTranslations('lessonEditor.files');
  const tc = useTranslations('common');
  const lessonsApi = useLessonsApi();
  const course = useEditedCourse();
  const rules = useEditRules();
  const run = useRunAction();
  const storeLesson = useStoreLesson(course.id);
  const checkFile = useFileCheck();
  const addInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [editing, setEditing] = useState<TutorAttachmentDto | null>(null);
  const [replacing, setReplacing] = useState<TutorAttachmentDto | null>(null);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<TutorAttachmentDto>();
  const [busy, setBusy] = useState(false);
  const [order, setOrder] = useState<string[] | null>(null);
  const files = lesson.attachments;
  // Optimistic order while a reorder is saved.
  const shown = order
    ? order
        .map((id) => files.find((item) => item.id === id))
        .filter((item): item is TutorAttachmentDto => item !== undefined)
    : files;

  const pick = (input: HTMLInputElement, then: (file: File) => void) => {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const problem = checkFile(file, 'pdf');
    if (problem) toast.error(problem);
    else then(file);
  };

  const upload = async (file: File, values: { displayName: string; kind: Kind }) => {
    const next = await run(
      async () =>
        lessonsApi.addAttachment(
          lesson.id,
          { displayName: values.displayName, kind: values.kind },
          file,
        ),
      t('added'),
    );
    if (next) storeLesson(next);
    return next !== null;
  };

  const update = async (attachment: TutorAttachmentDto, body: UpdateAttachmentDto) => {
    const next = await run(
      async () => lessonsApi.updateAttachment(attachment.id, body),
      t('updated'),
    );
    if (next) storeLesson(next);
    return next !== null;
  };

  const replace = async (attachment: TutorAttachmentDto, file: File) => {
    const next = await run(
      async () => lessonsApi.replaceAttachmentFile(attachment.id, file),
      t('replaced'),
    );
    if (next) storeLesson(next);
  };

  const reorder = (ids: string[]) => {
    setOrder(ids);
    void run(async () => lessonsApi.reorderAttachments(lesson.id, ids)).then((next) => {
      if (next) storeLesson(next);
      setOrder(null);
    });
  };

  const remove = async () => {
    if (!deleting) return;
    setBusy(true);
    const next = await run(async () => lessonsApi.removeAttachment(deleting.id), t('deleted'));
    setBusy(false);
    if (next) {
      storeLesson(next);
      closeDelete();
    }
  };

  const canAdd = rules.canEdit && files.length < MAX_FILES;
  return (
    <EditorSection
      id="lesson-files-title"
      title={t('title')}
      description={t('hint')}
      actions={
        canAdd ? (
          <Button type="button" variant="outline" onClick={() => addInput.current?.click()}>
            <Plus aria-hidden="true" className="size-5" />
            {t('add')}
          </Button>
        ) : undefined
      }
    >
      {shown.length === 0 ? (
        <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
          {t('empty')}
        </p>
      ) : (
        <SortableList
          items={shown}
          label={t('listLabel')}
          itemLabel={(attachment) => attachment.displayName}
          disabled={!rules.canRestructure}
          className="gap-2"
          onReorder={reorder}
          renderItem={(attachment) => (
            <FileRow
              attachment={attachment}
              canEdit={rules.canEdit}
              canDelete={rules.canRestructure}
              onEdit={() => {
                setEditing(attachment);
              }}
              onReplace={() => {
                setReplacing(attachment);
                replaceInput.current?.click();
              }}
              onDelete={() => {
                askDelete(attachment);
              }}
            />
          )}
        />
      )}
      {files.length >= MAX_FILES ? (
        <p className="text-sm text-text-muted">{t('full', { max: MAX_FILES })}</p>
      ) : null}
      <p className="text-sm text-text-muted">{t('rules')}</p>

      <input
        ref={addInput}
        type="file"
        accept={FILE_RULES.pdf.accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={t('add')}
        onChange={(event) => {
          pick(event.target, setPending);
        }}
      />
      <input
        ref={replaceInput}
        type="file"
        accept={FILE_RULES.pdf.accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={t('replace')}
        onChange={(event) => {
          const target = replacing;
          pick(event.target, (file) => {
            if (target) void replace(target, file);
          });
          setReplacing(null);
        }}
      />
      <FileDialog
        open={pending !== null || editing !== null}
        onOpenChange={(open) => {
          if (!open) {
            setPending(null);
            setEditing(null);
          }
        }}
        file={pending}
        attachment={editing}
        onSubmit={async (values) => {
          if (editing) return update(editing, values);
          if (pending) return upload(pending, values);
          return false;
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('deleteTitle', { name: deleting?.displayName ?? '' })}
        confirmLabel={t('delete')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void remove()}
      />
    </EditorSection>
  );
}
