'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useCoursesApi, useStoreCourse } from '@/api/courses';
import { FormAlert } from '@/shared/components/form-field';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { routes } from '@/lib/routes';
import { useLeaveWarning } from '@/lib/use-leave-warning';
import { parsePrice, type PriceDraft, type PriceProblem } from '@/lib/price';
import { PriceField } from '@/components/pricing/price-field';
import {
  BASICS_FIELDS,
  courseBody,
  courseSchema,
  emptyCourseValues,
  type CourseValues,
} from './course-form';
import { BasicsFields, DetailsFields } from './course-fields';

const STEPS = ['basics', 'details', 'price'] as const;
const LAST_STEP = STEPS.length - 1;

function Stepper({ step }: { step: number }) {
  const t = useTranslations('courses.create');
  return (
    <ol className="flex items-center gap-3" aria-label={t('stepsLabel')}>
      {STEPS.map((key, index) => {
        const done = index < step;
        const current = index === step;
        return (
          <li
            key={key}
            className="flex flex-1 items-center gap-2 last:flex-none sm:gap-3"
            aria-current={current ? 'step' : undefined}
          >
            <span
              className={cn(
                'inline-flex size-9 shrink-0 items-center justify-center rounded-full font-semibold',
                current
                  ? 'bg-highlight text-text'
                  : done
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-muted text-text-muted',
              )}
            >
              {done ? <Check aria-hidden="true" className="size-5" /> : index + 1}
            </span>
            <span
              className={cn(
                'font-medium whitespace-nowrap',
                current ? 'text-text' : 'text-text-muted max-sm:sr-only',
              )}
            >
              {t(`steps.${key}`)}
            </span>
            {index < STEPS.length - 1 ? (
              <span aria-hidden="true" className="h-px flex-1 bg-border" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

/** T-CRS-01: three short steps (basics, details, price), then the course editor opens. */
export function CreateCourse() {
  const t = useTranslations('courses.create');
  const tn = useTranslations('nav');
  const tf = useTranslations('courses.form');
  const tc = useTranslations('common');
  const coursesApi = useCoursesApi();
  const router = useRouter();
  const storeCourse = useStoreCourse();
  const errorMessage = useErrorMessage();
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const [price, setPrice] = useState<PriceDraft>({ free: false, amount: '' });
  const [priceProblem, setPriceProblem] = useState<PriceProblem | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const form = useForm<CourseValues>({
    resolver: zodResolver(courseSchema(tf)),
    defaultValues: emptyCourseValues(),
  });
  const { isSubmitting, isDirty } = form.formState;
  useLeaveWarning(isDirty && !created);

  const goTo = (next: number) => {
    setStep(next);
    // Move focus to the step heading so screen readers hear the change.
    setTimeout(() => headingRef.current?.focus(), 0);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const parsed = parsePrice(price);
    if ('problem' in parsed) {
      setPriceProblem(parsed.problem);
      return;
    }
    try {
      const course = await coursesApi.create({ ...courseBody(values), price: parsed.amount });
      setCreated(true);
      storeCourse(course);
      toast.success(t('created'));
      router.replace(routes.course(course.id));
    } catch (error) {
      setFormError(errorMessage(error));
    }
  });

  return (
    <PageContainer size="narrow">
      <div className="flex flex-col items-start gap-1">
        <Link
          href={routes.courses}
          className="inline-flex min-h-11 items-center text-[0.8125rem] text-text-muted underline underline-offset-4 hover:text-text max-md:-mt-3 md:min-h-8"
        >
          {tn('courses')}
        </Link>
        <PageHeader title={t('title')} description={t('subtitle')} />
      </div>
      <Stepper step={step} />
      <form
        noValidate
        onSubmit={(event) => {
          if (step === 0) {
            event.preventDefault();
            void form.trigger([...BASICS_FIELDS], { shouldFocus: true }).then((valid) => {
              if (valid) goTo(1);
            });
          } else if (step < LAST_STEP) {
            event.preventDefault();
            void form.trigger(undefined, { shouldFocus: true }).then((valid) => {
              if (valid) goTo(step + 1);
            });
          } else {
            void onSubmit(event);
          }
        }}
        className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5 md:p-6"
      >
        <h2 ref={headingRef} tabIndex={-1} className="text-lg font-semibold focus:outline-none">
          {t(`steps.${STEPS[step] ?? 'basics'}`)}
        </h2>
        <FormAlert message={formError} />
        {step === 0 ? <BasicsFields form={form} /> : null}
        {step === 1 ? <DetailsFields form={form} /> : null}
        {step === 2 ? (
          <>
            <p className="text-text-muted">{t('priceIntro')}</p>
            <PriceField
              value={price}
              problem={priceProblem}
              onChange={(next) => {
                setPrice(next);
                setPriceProblem(null);
              }}
            />
          </>
        ) : null}
        <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step === 0 ? (
            <span />
          ) : (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                goTo(step - 1);
              }}
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
              {tc('back')}
            </Button>
          )}
          {step < LAST_STEP ? (
            <Button type="submit">
              {tc('continue')}
              <ArrowRight aria-hidden="true" className="size-5" />
            </Button>
          ) : (
            <Button type="submit" loading={isSubmitting}>
              {t('submit')}
            </Button>
          )}
        </div>
      </form>
      <p className="text-sm text-text-muted">{t('laterHint')}</p>
    </PageContainer>
  );
}
