'use client';

import {
  type CoursePricingDto,
  type SaleDto,
  useCoursePricing,
  useEarnings,
  usePricingApi,
  useStorePricing,
} from '@/api/pricing';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { ArrowRight, Check, Tag } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { Section, StatBox, StatBoxes, StatusDot, TABLE_HEAD } from '@/components/common/section';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { parsePrice, priceDraft, type PriceDraft, type PriceProblem } from '@/lib/price';
import { useMoney } from '@/lib/use-money';
import { PriceAmount } from './price-field';
import { useDateFormat } from '@/lib/use-date-format';

/** "20% off" or "LKR 500 off". */
function useSaleValue() {
  const t = useTranslations('pricing.sales');
  const money = useMoney();
  return (sale: SaleDto) =>
    sale.discountType === 'PERCENT'
      ? t('percentOff', { value: sale.value })
      : t('amountOff', { amount: money(sale.value) });
}

function PriceEditor({ pricing }: { pricing: CoursePricingDto }) {
  const t = useTranslations('pricing.course');
  const tf = useTranslations('pricing.field');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const pricingApi = usePricingApi();
  const storePricing = useStorePricing();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const formatDate = useDateFormat();
  const saleValue = useSaleValue();
  const [draft, setDraft] = useState<PriceDraft>(() => ({
    free: false,
    amount: priceDraft(pricing.amount).amount,
  }));
  const [problem, setProblem] = useState<PriceProblem | null>(null);
  const [saving, setSaving] = useState<'free' | 'paid' | null>(null);
  const [confirmFree, setConfirmFree] = useState(false);

  const isFree = pricing.priceSet && pricing.isFree;
  const isPaid = pricing.priceSet && !pricing.isFree;
  const parsed = parsePrice(draft);
  const changed = 'problem' in parsed || parsed.amount !== pricing.amount || !isPaid;

  const store = async (amount: number, kind: 'free' | 'paid') => {
    setSaving(kind);
    try {
      const next = await pricingApi.setPrice(course.id, amount);
      storePricing(next);
      toast.success(next.isFree ? t('savedFree') : t('saved', { price: money(next.amount) }));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(null);
      setConfirmFree(false);
    }
  };
  const savePaid = () => {
    if ('problem' in parsed) setProblem(parsed.problem);
    else void store(parsed.amount, 'paid');
  };

  const sale = pricing.activeSale;
  const currentTag = <span className="text-sm text-text-muted">{t('currentChoice')}</span>;
  const actionClass =
    'min-h-14 w-full justify-between rounded-none px-5 text-ui font-semibold md:px-6 md:text-ui';
  return (
    <section aria-labelledby="price-title" className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <h2 id="price-title" className="text-[1.0625rem] font-semibold">
          {t('priceTitle')}
        </h2>
        <p className="text-ui text-text-muted">{t('priceHint')}</p>
        {!pricing.priceSet ? <p className="text-ui font-medium">{t('notSet')}</p> : null}
      </div>

      <div className="grid overflow-hidden rounded-card border border-border bg-surface md:grid-cols-2">
        <div className="flex flex-col border-border max-md:border-b md:border-r">
          <div className="flex flex-1 flex-col gap-4 bg-background p-5 md:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-ui font-semibold">{tf('free')}</h3>
              {isFree ? currentTag : null}
            </div>
            <p className="text-[2.5rem] leading-none font-semibold tracking-[-0.03em]">
              {t('free')}
            </p>
            <Points items={[tf('freeHint'), tf('freeHint2')]} />
          </div>
          <Button
            type="button"
            className={actionClass}
            loading={saving === 'free'}
            disabled={isFree || saving !== null}
            onClick={() => {
              if (isPaid) setConfirmFree(true);
              else void store(0, 'free');
            }}
          >
            {t(isFree ? 'isFree' : 'makeFree')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </div>

        <form
          noValidate
          className="flex flex-col"
          onSubmit={(event) => {
            event.preventDefault();
            if (changed && !saving) savePaid();
          }}
        >
          <div className="flex flex-1 flex-col gap-4 p-5 md:p-6">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-ui font-semibold">{tf('paid')}</h3>
              {isPaid ? currentTag : null}
            </div>
            <PriceAmount
              large
              value={draft.amount}
              problem={problem}
              disabled={saving !== null}
              onChange={(amount) => {
                setDraft({ free: false, amount });
                setProblem(null);
              }}
            />
            {sale ? (
              <p className="flex flex-wrap items-center gap-2 text-sm">
                <Tag aria-hidden="true" className="size-4" />
                <span>
                  {t('current')}:{' '}
                  <strong className="font-semibold tabular-nums">
                    {money(pricing.effectivePrice)}
                  </strong>{' '}
                  <span className="text-text-muted tabular-nums line-through">
                    {money(pricing.amount)}
                  </span>
                </span>
                <span className="basis-full text-text-muted">
                  {t('onSale', {
                    label: sale.label ?? t('saleFallback'),
                    value: saleValue(sale),
                    end: formatDate(sale.endsAt, { dateStyle: 'medium' }),
                  })}
                </span>
              </p>
            ) : null}
            <Points items={[tf('paidHint'), t('saveHint')]} />
          </div>
          <Button
            type="submit"
            variant="highlight"
            className={actionClass}
            loading={saving === 'paid'}
            disabled={!changed || saving !== null}
          >
            {t('save')}
            <ArrowRight aria-hidden="true" className="size-4" />
          </Button>
        </form>
      </div>
      <ConfirmDialog
        open={confirmFree}
        onOpenChange={setConfirmFree}
        title={t('makeFreeTitle')}
        description={t('makeFreeText')}
        confirmLabel={t('makeFree')}
        cancelLabel={tc('cancel')}
        tone="primary"
        loading={saving === 'free'}
        onConfirm={() => void store(0, 'free')}
      />
    </section>
  );
}

/** Short facts with a black tick. */
function Points({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-2.5 text-sm">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="mt-px flex size-[1.125rem] shrink-0 items-center justify-center rounded-full bg-text text-surface"
          >
            <Check className="size-3" strokeWidth={3} />
          </span>
          {item}
        </li>
      ))}
    </ul>
  );
}

function Sales({ pricing }: { pricing: CoursePricingDto }) {
  const t = useTranslations('pricing.sales');
  const format = useFormatter();
  const saleValue = useSaleValue();
  const sales = [...(pricing.activeSale ? [pricing.activeSale] : []), ...pricing.upcomingSales];
  return (
    <Section id="sales-title" title={t('title')} description={t('hint')}>
      {sales.length === 0 ? (
        <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
          {t('empty')}
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-card border border-border bg-surface">
          {sales.map((sale) => {
            const running = sale.id === pricing.activeSale?.id;
            return (
              <li
                key={sale.id}
                className="flex flex-col gap-1 px-5 py-4 text-ui sm:flex-row sm:items-center sm:gap-4"
              >
                <StatusDot tone={running ? 'success' : 'neutral'}>
                  {running ? t('running') : t('upcoming')}
                </StatusDot>
                <span className="font-medium">{sale.label ?? t('fallback')}</span>
                <span className="tabular-nums">{saleValue(sale)}</span>
                <span className="text-sm text-text-muted sm:ml-auto">
                  {format.dateTimeRange(new Date(sale.startsAt), new Date(sale.endsAt), {
                    dateStyle: 'medium',
                  })}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Section>
  );
}

function CourseIncome() {
  const t = useTranslations('pricing.course');
  const course = useEditedCourse();
  const earnings = useEarnings(null);
  const money = useMoney();
  const format = useFormatter();
  const row = earnings.data?.courses.find((item) => item.courseId === course.id);

  return (
    <Section id="income-title" title={t('incomeTitle')}>
      {earnings.isPending ? (
        <Skeleton className="h-20 rounded-control" />
      ) : earnings.isError || !row ? (
        <p className="text-text-muted">{t('incomeUnavailable')}</p>
      ) : (
        <StatBoxes>
          <StatBox label={t('salesThisYear')} value={format.number(row.yearSales)} />
          <StatBox label={t('incomeThisYear')} value={money(row.yearIncome)} />
          <StatBox label={t('salesAllTime')} value={format.number(row.sales)} />
          <StatBox label={t('incomeAllTime')} value={money(row.income)} />
        </StatBoxes>
      )}
    </Section>
  );
}

function History({ pricing }: { pricing: CoursePricingDto }) {
  const t = useTranslations('pricing.history');
  const formatDate = useDateFormat();
  const money = useMoney();
  if (pricing.history.length === 0) return null;
  const date = (value: string) => formatDate(value, { dateStyle: 'medium' });
  return (
    <Section id="history-title" title={t('title')}>
      <div className="relative overflow-x-auto rounded-card border border-border bg-surface">
        <table className="w-full min-w-[22rem] text-left text-sm">
          <thead className={TABLE_HEAD}>
            <tr>
              <th scope="col" className="px-5 py-3">
                {t('price')}
              </th>
              <th scope="col" className="px-5 py-3">
                {t('from')}
              </th>
              <th scope="col" className="px-5 py-3">
                {t('until')}
              </th>
            </tr>
          </thead>
          <tbody>
            {pricing.history.map((entry) => (
              <tr key={entry.validFrom} className="border-b border-border last:border-0">
                <td className="px-5 py-3.5 font-medium tabular-nums">
                  {entry.amount > 0 ? money(entry.amount) : t('free')}
                </td>
                <td className="px-5 py-3.5 text-text-muted">{date(entry.validFrom)}</td>
                <td className="px-5 py-3.5">
                  {entry.validTo ? (
                    date(entry.validTo)
                  ) : (
                    <StatusDot tone="success">{t('current')}</StatusDot>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Section>
  );
}

/** The course's Pricing page: list price (tutor), sales (team), income, history. */
export function CoursePricing() {
  const t = useTranslations('pricing.course');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const pricing = useCoursePricing(course.id);

  if (pricing.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
        <Skeleton className="h-72 rounded-card" />
        <Skeleton className="h-32 rounded-card" />
      </div>
    );
  }
  if (pricing.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void pricing.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  return (
    <div className="flex flex-col gap-9">
      <PriceEditor key={`${course.id}-${String(pricing.data.amount)}`} pricing={pricing.data} />
      <CourseIncome />
      <Sales pricing={pricing.data} />
      <History pricing={pricing.data} />
    </div>
  );
}
