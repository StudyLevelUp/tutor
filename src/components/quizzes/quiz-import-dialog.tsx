'use client';

import { ApiError } from '@/api/core';
import { type TutorQuizDto, useQuizzesApi, useStoreQuiz } from '@/api/quizzes';
import { TABLE_HEAD } from '@/components/common/section';
import { FormAlert } from '@/shared/components/form-field';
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
import { toast } from '@/ui/components/toaster';
import { Download, FileUp } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { FILE_RULES } from '@/lib/files';
import {
  IMPORT_HEADER,
  QUIZ_LIMITS,
  importErrorsFromDetails,
  importTemplate,
  type ImportRowError,
} from '@/lib/quiz-rules';
import { useFileCheck } from '@/lib/use-file-message';

function ImportForm({
  courseId,
  quiz,
  onDone,
}: {
  courseId: string;
  quiz: TutorQuizDto;
  onDone: () => void;
}) {
  const t = useTranslations('quizBuilder.import');
  const tc = useTranslations('common');
  const quizzesApi = useQuizzesApi();
  const store = useStoreQuiz(courseId);
  const errorMessage = useErrorMessage();
  const checkFile = useFileCheck();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<ImportRowError[]>([]);
  const [busy, setBusy] = useState(false);

  const downloadTemplate = () => {
    const csv = importTemplate([
      {
        question: t('example1.question'),
        options: [t('example1.a'), t('example1.b'), t('example1.c'), t('example1.d')],
        explanation: t('example1.explanation'),
      },
      {
        question: t('example2.question'),
        options: [t('example2.a'), t('example2.b')],
        explanation: '',
      },
    ]);
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'elearner-quiz-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const pick = (picked: File | undefined) => {
    if (!picked) return;
    setRowErrors([]);
    const fileProblem = picked.name.toLowerCase().endsWith('.csv')
      ? checkFile(picked, 'csv')
      : t('notCsv');
    setProblem(fileProblem);
    setFile(fileProblem ? null : picked);
  };

  const upload = async () => {
    if (!file) {
      setProblem(t('chooseFile'));
      return;
    }
    setBusy(true);
    setProblem(null);
    setRowErrors([]);
    try {
      const result = await quizzesApi.importQuestions(quiz.id, file);
      store(result.quiz);
      toast.success(t('imported', { count: result.importedCount }));
      onDone();
    } catch (error) {
      const rows = error instanceof ApiError ? importErrorsFromDetails(error.details) : [];
      if (rows.length) {
        setRowErrors(rows);
        setProblem(t('nothingImported', { count: rows.length }));
      } else {
        setProblem(errorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <ol className="flex list-decimal flex-col gap-1 pl-5 text-ui">
        <li>{t('step1')}</li>
        <li>{t('step2', { max: QUIZ_LIMITS.importMaxRows })}</li>
        <li>{t('step3')}</li>
      </ol>
      <p className="overflow-x-auto rounded-control bg-surface-muted px-3 py-2 font-mono text-xs whitespace-nowrap">
        {IMPORT_HEADER}
      </p>
      <Button type="button" variant="outline" className="self-start" onClick={downloadTemplate}>
        <Download aria-hidden="true" className="size-4" />
        {t('template')}
      </Button>

      <div className="flex flex-col gap-2 rounded-control bg-surface-muted p-4">
        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={() => input.current?.click()}
        >
          <FileUp aria-hidden="true" className="size-4" />
          {file ? t('chooseAnother') : t('choose')}
        </Button>
        <p className="text-sm text-text-muted" aria-live="polite">
          {file ? t('chosen', { name: file.name }) : t('limits')}
        </p>
        <input
          ref={input}
          type="file"
          accept={FILE_RULES.csv.accept}
          className="sr-only"
          tabIndex={-1}
          aria-label={t('choose')}
          onChange={(event) => {
            const picked = event.target.files?.[0];
            event.target.value = '';
            pick(picked);
          }}
        />
      </div>

      <FormAlert message={problem} />
      {rowErrors.length ? (
        <div className="max-h-64 overflow-auto rounded-control border border-border">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">{t('errorsCaption')}</caption>
            <thead className={`sticky top-0 ${TABLE_HEAD}`}>
              <tr>
                <th scope="col" className="px-3 py-2">
                  {t('row')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('column')}
                </th>
                <th scope="col" className="px-3 py-2">
                  {t('problem')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rowErrors.map((row, index) => (
                <tr key={`${String(row.row)}-${String(index)}`} className="border-t border-border">
                  <td className="px-3 py-2 tabular-nums">{row.row || '–'}</td>
                  <td className="px-3 py-2 font-mono text-xs">{row.column ?? '–'}</td>
                  <td className="px-3 py-2">{row.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <DialogFooter className="mt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          {tc('cancel')}
        </Button>
        <Button
          type="button"
          variant="highlight"
          loading={busy}
          disabled={!file}
          onClick={() => void upload()}
        >
          {t('submit')}
        </Button>
      </DialogFooter>
    </div>
  );
}

/** Import questions from a CSV file, all or nothing, with a row-error report (T-QZ-05). */
export function QuizImportDialog({
  open,
  onOpenChange,
  courseId,
  quiz,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  courseId: string;
  quiz: TutorQuizDto;
}) {
  const t = useTranslations('quizBuilder.import');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent closeLabel={tc('close')} className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('title')}</DialogTitle>
          <DialogDescription>{t('hint')}</DialogDescription>
        </DialogHeader>
        {open ? (
          <ImportForm
            courseId={courseId}
            quiz={quiz}
            onDone={() => {
              onOpenChange(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
