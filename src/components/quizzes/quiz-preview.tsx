'use client';

import { useQuizPreview } from '@/api/quizzes';
import { QuizOptions } from '@/shared/components/quiz-options';
import { Button } from '@/ui/components/button';
import { Dialog, DialogContent, DialogTitle } from '@/ui/components/dialog';
import { ProgressBar } from '@/ui/components/progress-bar';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { ChevronLeft, ChevronRight, Eye, Timer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

function PreviewBody({ quizId }: { quizId: string }) {
  const t = useTranslations('quizBuilder.preview');
  const tq = useTranslations('quiz');
  const tc = useTranslations('common');
  const preview = useQuizPreview(quizId);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  if (preview.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-3 p-5">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    );
  }
  if (preview.isError) {
    return (
      <div className="p-5">
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void preview.refetch()}>{tc('retry')}</Button>}
        />
      </div>
    );
  }
  const quiz = preview.data;
  const total = quiz.questions.length;
  if (total === 0) return <p className="p-5 text-text-muted">{t('empty')}</p>;
  const current = Math.min(index, total - 1);
  const question = quiz.questions[current];
  if (!question) return null;
  const answered = quiz.questions.filter((item) => answers[item.id]).length;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2 border-b border-border px-5 pb-3">
        <p className="text-sm text-text-muted">
          {t('meta', { passMark: quiz.passMarkPercent, questions: total })}
          {quiz.timeLimitSeconds ? (
            <span className="ml-2 inline-flex items-center gap-1">
              <Timer aria-hidden="true" className="size-4" />
              {t('timeLimit', { minutes: Math.round(quiz.timeLimitSeconds / 60) })}
            </span>
          ) : null}
        </p>
        {quiz.instructions && current === 0 ? (
          <p className="rounded-control bg-surface-muted px-3 py-2 text-sm whitespace-pre-line">
            {quiz.instructions}
          </p>
        ) : null}
        <p className="font-semibold">{tq('questionOf', { number: current + 1, total })}</p>
        <ProgressBar value={(answered / total) * 100} label={tq('progressLabel')} className="h-1" />
      </div>
      <div className="flex flex-col gap-5 px-5 py-5">
        {question.questionText ? (
          <p className="text-lg leading-relaxed font-medium whitespace-pre-line">
            {question.questionText}
          </p>
        ) : null}
        {question.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- signed, short-lived URL
          <img
            src={question.imageUrl}
            alt={question.questionText ?? tq('questionImage', { number: current + 1 })}
            className="max-h-80 self-start rounded-control border border-border object-contain"
          />
        ) : null}
        <QuizOptions
          name={`preview-${question.id}`}
          options={question.options}
          selectedId={answers[question.id] ?? null}
          onSelect={(optionId) => {
            setAnswers((all) => ({ ...all, [question.id]: optionId }));
          }}
          label={tq('questionOf', { number: current + 1, total })}
          optionLabel={(letter) => tq('optionLabel', { letter })}
        />
      </div>
      <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-border bg-surface px-5 py-3">
        <Button
          variant="outline"
          disabled={current === 0}
          onClick={() => {
            setIndex(current - 1);
          }}
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
          {tq('previous')}
        </Button>
        <Button
          variant={current === total - 1 ? 'outline' : 'primary'}
          disabled={current === total - 1}
          onClick={() => {
            setIndex(current + 1);
          }}
        >
          {tq('next')}
          <ChevronRight aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </div>
  );
}

/**
 * "Preview as student" (T-QZ-06): the quiz as students see it, from the
 * API's preview (no correct answers, shuffled as configured). Nothing is
 * saved or scored.
 */
export function QuizPreview({
  open,
  onOpenChange,
  quizId,
  title,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quizId: string;
  title: string;
}) {
  const t = useTranslations('quizBuilder.preview');
  const tc = useTranslations('common');
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={tc('close')}
        className="max-h-[92dvh] gap-0 overflow-y-auto p-0 sm:max-w-3xl"
      >
        <div className="flex flex-col gap-2 p-5 pr-16">
          <p className="inline-flex items-center gap-1.5 self-start rounded-full bg-accent-soft px-3 py-1 text-sm font-medium text-accent-dark">
            <Eye aria-hidden="true" className="size-4" />
            {t('badge')}
          </p>
          <DialogTitle className="text-xl font-semibold">{title}</DialogTitle>
          <p className="text-sm text-text-muted">{t('hint')}</p>
        </div>
        {open ? <PreviewBody quizId={quizId} /> : null}
      </DialogContent>
    </Dialog>
  );
}
