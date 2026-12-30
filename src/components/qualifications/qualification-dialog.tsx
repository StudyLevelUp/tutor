'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type QualificationDto,
  useQualifications,
  useQualificationsApi,
} from '@/api/qualifications';
import { queryKeys } from '@/api/query-keys';
import { FormAlert, FormField } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/ui/components/dialog';
import { Checkbox, Input, Select, Textarea } from '@/ui/components/form-controls';
import { toast } from '@/ui/components/toaster';
import { useQueryClient } from '@tanstack/react-query';
import { FileText, Lock, Paperclip, Trash2 } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FILE_RULES } from '@/lib/files';
import { qualificationYearProblem } from '@/lib/qualification-years';
import { useFileCheck } from '@/lib/use-file-message';

const TYPES = ['DEGREE', 'DIPLOMA', 'CERTIFICATE', 'OTHER'] as const;
const MAX_DOCUMENTS = 5;
const MAX_DESCRIPTION = 1000;

/** The private supporting documents of a saved qualification (T-QUA-06). */
function Documents({ initial }: { initial: QualificationDto }) {
  const t = useTranslations('qualifications');
  // Read the live copy: uploads and removals update the list cache.
  const qualification = useQualifications().data?.find((item) => item.id === initial.id) ?? initial;
  const format = useFormatter();
  const qualificationsApi = useQualificationsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const store = (next: QualificationDto) => {
    queryClient.setQueryData<QualificationDto[]>(queryKeys.qualifications, (list) =>
      list?.map((item) => (item.id === next.id ? next : item)),
    );
  };
  const upload = async (file: File) => {
    setBusy('upload');
    try {
      store(await qualificationsApi.addDocument(qualification.id, file));
      toast.success(t('documentAdded'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  };
  const remove = async (documentId: string) => {
    setBusy(documentId);
    try {
      await qualificationsApi.removeDocument(qualification.id, documentId);
      store({
        ...qualification,
        documents: qualification.documents.filter((document) => document.id !== documentId),
      });
      toast.success(t('documentRemoved'));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {qualification.documents.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {qualification.documents.map((document) => (
            <li
              key={document.id}
              className="flex items-center gap-3 rounded-control border border-border px-3 py-2"
            >
              <FileText aria-hidden="true" className="size-5 shrink-0 text-text-muted" />
              <a
                href={document.downloadUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 truncate text-text underline underline-offset-4 hover:no-underline"
              >
                {document.fileName}
              </a>
              <span className="shrink-0 text-sm text-text-muted">
                {format.number(document.sizeBytes / (1024 * 1024), { maximumFractionDigits: 1 })} MB
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('documentRemove', { name: document.fileName })}
                loading={busy === document.id}
                disabled={busy !== null}
                onClick={() => void remove(document.id)}
              >
                <Trash2 aria-hidden="true" className="size-5" />
              </Button>
            </li>
          ))}
        </ul>
      ) : null}
      {qualification.documents.length < MAX_DOCUMENTS ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          loading={busy === 'upload'}
          disabled={busy !== null}
          onClick={() => input.current?.click()}
        >
          <Paperclip aria-hidden="true" className="size-4" />
          {t('documentAdd')}
        </Button>
      ) : null}
      <input
        ref={input}
        type="file"
        accept={FILE_RULES.certificate.accept}
        className="sr-only"
        tabIndex={-1}
        aria-label={t('documentAdd')}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          const problem = checkFile(file, 'certificate');
          if (problem) toast.error(problem);
          else void upload(file);
        }}
      />
    </div>
  );
}

function QualificationForm({
  qualification,
  onDone,
}: {
  qualification: QualificationDto | null;
  onDone: () => void;
}) {
  const t = useTranslations('qualifications');
  const ta = useTranslations('auth');
  const tc = useTranslations('common');
  const qualificationsApi = useQualificationsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const [formError, setFormError] = useState<string | null>(null);
  const [staged, setStaged] = useState<File | null>(null);
  const stagedInput = useRef<HTMLInputElement>(null);
  const currentYear = new Date().getFullYear();

  const year = z
    .string()
    .trim()
    .regex(/^\d{4}$/, t('yearInvalid'));
  const schema = z
    .object({
      qualificationType: z.enum(TYPES),
      title: z.string().trim().min(2, ta('validation.required')).max(200),
      institution: z.string().trim().min(2, ta('validation.required')).max(200),
      fieldOfStudy: z.string().trim().max(200),
      startYear: year,
      endYear: z.string().trim(),
      isCurrentlyStudying: z.boolean(),
      description: z
        .string()
        .trim()
        .max(MAX_DESCRIPTION, t('tooLong', { max: MAX_DESCRIPTION })),
    })
    .superRefine((values, context) => {
      if (!values.isCurrentlyStudying && values.endYear !== '' && !/^\d{4}$/.test(values.endYear)) {
        context.addIssue({ code: 'custom', path: ['endYear'], message: t('yearInvalid') });
        return;
      }
      if (!/^\d{4}$/.test(values.startYear)) return;
      const problem = qualificationYearProblem(
        {
          startYear: Number(values.startYear),
          endYear:
            values.isCurrentlyStudying || values.endYear === '' ? null : Number(values.endYear),
          isCurrentlyStudying: values.isCurrentlyStudying,
        },
        currentYear,
      );
      if (!problem) return;
      const message =
        problem.reason === 'range'
          ? t('yearRange', { min: problem.min, max: problem.max })
          : problem.reason === 'required'
            ? t('endYearRequired')
            : t('endBeforeStart');
      context.addIssue({ code: 'custom', path: [problem.field], message });
    });
  type Values = z.infer<typeof schema>;
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      qualificationType: qualification?.qualificationType ?? 'DEGREE',
      title: qualification?.title ?? '',
      institution: qualification?.institution ?? '',
      fieldOfStudy: qualification?.fieldOfStudy ?? '',
      startYear: qualification ? String(qualification.startYear) : '',
      endYear: qualification?.endYear ? String(qualification.endYear) : '',
      isCurrentlyStudying: qualification?.isCurrentlyStudying ?? false,
      description: qualification?.description ?? '',
    },
  });
  const { errors, isSubmitting } = form.formState;
  const studying = useWatch({ control: form.control, name: 'isCurrentlyStudying' });

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const body = {
      qualificationType: values.qualificationType,
      title: values.title,
      institution: values.institution,
      fieldOfStudy: values.fieldOfStudy || null,
      startYear: Number(values.startYear),
      endYear: values.isCurrentlyStudying ? null : Number(values.endYear),
      isCurrentlyStudying: values.isCurrentlyStudying,
      description: values.description || null,
    };
    try {
      const saved = qualification
        ? await qualificationsApi.update(qualification.id, body)
        : await qualificationsApi.create(body);
      if (staged) {
        try {
          await qualificationsApi.addDocument(saved.id, staged);
        } catch (error) {
          // The qualification is saved; only the document failed.
          toast.error(errorMessage(error));
        }
      }
      await queryClient.invalidateQueries({ queryKey: queryKeys.qualifications });
      toast.success(qualification ? t('updated') : t('added'));
      onDone();
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <form
      noValidate
      onSubmit={(event) => void onSubmit(event)}
      className="mt-4 flex flex-col gap-4"
    >
      <FormAlert message={formError} />
      <FormField id="q-type" label={t('type')}>
        {(field) => (
          <Select {...field} {...form.register('qualificationType')}>
            {TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`types.${type}`)}
              </option>
            ))}
          </Select>
        )}
      </FormField>
      <FormField
        id="q-title"
        label={t('titleLabel')}
        hint={t('titleHint')}
        error={errors.title?.message}
      >
        {(field) => <Input {...field} {...form.register('title')} />}
      </FormField>
      <FormField id="q-institution" label={t('institution')} error={errors.institution?.message}>
        {(field) => <Input {...field} {...form.register('institution')} />}
      </FormField>
      <FormField
        id="q-field"
        label={t('field')}
        optional={tc('optional')}
        error={errors.fieldOfStudy?.message}
      >
        {(field) => <Input {...field} {...form.register('fieldOfStudy')} />}
      </FormField>
      <div className="grid grid-cols-2 gap-4">
        <FormField id="q-start" label={t('startYear')} error={errors.startYear?.message}>
          {(field) => (
            <Input {...field} {...form.register('startYear')} inputMode="numeric" maxLength={4} />
          )}
        </FormField>
        <FormField id="q-end" label={t('endYear')} error={errors.endYear?.message}>
          {(field) => (
            <Input
              {...field}
              {...form.register('endYear')}
              inputMode="numeric"
              maxLength={4}
              disabled={studying}
              placeholder={studying ? t('present') : undefined}
            />
          )}
        </FormField>
      </div>
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm">
        <Checkbox
          {...form.register('isCurrentlyStudying', {
            onChange: () => {
              form.setValue('endYear', '');
              form.clearErrors('endYear');
            },
          })}
        />
        {t('currentlyStudying')}
      </label>
      <FormField
        id="q-description"
        label={t('description')}
        optional={tc('optional')}
        error={errors.description?.message}
      >
        {(field) => <Textarea {...field} {...form.register('description')} rows={3} />}
      </FormField>

      <fieldset className="flex flex-col gap-2 rounded-control bg-surface-muted p-4">
        <legend className="float-left w-full text-sm font-medium">{t('documents')}</legend>
        <p className="flex items-center gap-2 text-sm text-text-muted">
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          {t('documentsPrivate')}
        </p>
        {qualification ? (
          <Documents initial={qualification} />
        ) : (
          <div className="flex flex-col gap-2">
            {staged ? (
              <p className="flex items-center gap-2">
                <FileText aria-hidden="true" className="size-5 text-text-muted" />
                <span className="min-w-0 flex-1 truncate">{staged.name}</span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={t('documentRemove', { name: staged.name })}
                  onClick={() => {
                    setStaged(null);
                  }}
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                </Button>
              </p>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="self-start"
                onClick={() => stagedInput.current?.click()}
              >
                <Paperclip aria-hidden="true" className="size-4" />
                {t('documentAdd')}
              </Button>
            )}
            <input
              ref={stagedInput}
              type="file"
              accept={FILE_RULES.certificate.accept}
              className="sr-only"
              tabIndex={-1}
              aria-label={t('documentAdd')}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                const problem = checkFile(file, 'certificate');
                if (problem) toast.error(problem);
                else setStaged(file);
              }}
            />
          </div>
        )}
        <p className="text-sm text-text-muted">{t('documentHint')}</p>
      </fieldset>

      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={isSubmitting}>
          {qualification ? tc('save') : t('add')}
        </Button>
      </DialogFooter>
    </form>
  );
}

/** Add or edit a qualification (T-QUA-02, 03, 06, 08). */
export function QualificationDialog({
  open,
  qualification,
  onOpenChange,
}: {
  open: boolean;
  qualification: QualificationDto | null;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('qualifications');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')} className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{qualification ? t('editTitle') : t('addTitle')}</DialogTitle>
          <DialogDescription>{t('dialogHint')}</DialogDescription>
        </DialogHeader>
        {open ? (
          <QualificationForm
            key={qualification?.id ?? 'new'}
            qualification={qualification}
            onDone={() => {
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
