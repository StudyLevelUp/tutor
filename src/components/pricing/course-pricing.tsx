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
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { Tag } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { SectionCard } from '@/components/common/section-card';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { parsePrice, priceDraft, type PriceDraft, type PriceProblem } from '@/lib/price';
import { useMoney } from '@/lib/use-money';
import { PriceField } from './price-field';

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
  const course = useEditedCourse();
  const pricingApi = usePricingApi();
  const storePricing = useStorePricing();
  const errorMessage = useErrorMessage();
  const money = useMoney();
  const format = useFormatter();
  const saleValue = useSaleValue();
  const [draft, setDraft] = useState<PriceDraft>(() => priceDraft(pricing.amount));
  const [problem, setProblem] = useState<PriceProblem | null>(null);
  const [saving, setSaving] = useState(false);

  const parsed = parsePrice(draft);
  const changed = 'problem' in parsed || parsed.amount !== pricing.amount || !pricing.priceSet;

  const save = async () => {
    if ('problem' in parsed) {
      setProblem(parsed.problem);
      return;
    }
    setSaving(true);
    try {
      const next = await pricingApi.setPrice(course.id, parsed.amount);
      storePricing(next);
      setDraft(priceDraft(next.amount));
      toast.success(next.isFree ? t('savedFree') : t('saved', { price: money(next.amount) }));
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const sale = pricing.activeSale;
  return (
    <SectionCard id="price-title" title={t('priceTitle')} description={t('priceHint')}>
      <div className="flex flex-col gap-1 rounded-control bg-surface-muted px-4 py-3">
        <span className="text-sm text-text-muted">{t('current')}</span>
        {!pricing.priceSet ? (
          <span className="font-medium text-text-muted">{t('notSet')}</span>
        ) : sale ? (
          <span className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="text-2xl font-semibold tabular-nums">
              {money(pricing.effectivePrice)}
            </span>
            <span className="text-text-muted tabular-nums line-through">
              {money(pricing.amount)}
            </span>
          </span>
        ) : (
          <span className="text-2xl font-semibold tabular-nums">
            {pricing.isFree ? t('free') : money(pricing.amount)}
          </span>
        )}
        {sale ? (
          <span className="inline-flex flex-wrap items-center gap-2 text-sm">
            <Tag aria-hidden="true" className="size-4 text-accent-dark" />
            {t('onSale', {
              label: sale.label ?? t('saleFallback'),
              value: saleValue(sale),
              end: format.dateTime(new Date(sale.endsAt), { dateStyle: 'medium' }),
            })}
          </span>
        ) : null}
      </div>

      <PriceField
        value={draft}
        problem={problem}
        disabled={saving}
        onEnter={() => void save()}
        onChange={(next) => {
          setDraft(next);
          setProblem(null);
        }}
      />

      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center">
        <Button
          type="button"
          loading={saving}
          disabled={!changed}
          onClick={() => void save()}
          className="sm:self-auto"
        >
          {t('save')}
        </Button>
        <p className="text-sm text-text-muted">{t('saveHint')}</p>
      </div>
    </SectionCard>
  );
}

function Sales({ pricing }: { pricing: CoursePricingDto }) {
  const t = useTranslations('pricing.sales');
  const format = useFormatter();
  const saleValue = useSaleValue();
  const sales = [...(pricing.activeSale ? [pricing.activeSale] : []), ...pricing.upcomingSales];
  return (
    <SectionCard id="sales-title" title={t('title')} description={t('hint')}>
      {sales.length === 0 ? (
        <p className="rounded-control bg-surface-muted px-4 py-3 text-text-muted">{t('empty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {sales.map((sale) => {
            const running = sale.id === pricing.activeSale?.id;
            return (
              <li
                key={sale.id}
                className="flex flex-col gap-1 rounded-control border border-border px-4 py-3 sm:flex-row sm:items-center sm:gap-3"
              >
                <Badge tone={running ? 'success' : 'neutral'} className="self-start">
                  {running ? t('running') : t('upcoming')}
                </Badge>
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
    </SectionCard>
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
    <SectionCard id="income-title" title={t('incomeTitle')}>
      {earnings.isPending ? (
        <Skeleton className="h-20 rounded-control" />
      ) : earnings.isError || !row ? (
        <p className="text-text-muted">{t('incomeUnavailable')}</p>
      ) : (
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            [t('salesAllTime'), format.number(row.sales)],
            [t('incomeAllTime'), money(row.income)],
            [t('salesThisYear'), format.number(row.yearSales)],
            [t('incomeThisYear'), money(row.yearIncome)],
          ].map(([label, value]) => (
            <div key={label} className="flex min-w-0 flex-col gap-1">
              <dt className="text-sm text-text-muted">{label}</dt>
              <dd className="truncate text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </SectionCard>
  );
}

function History({ pricing }: { pricing: CoursePricingDto }) {
  const t = useTranslations('pricing.history');
  const format = useFormatter();
  const money = useMoney();
  if (pricing.history.length === 0) return null;
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  return (
    <SectionCard id="history-title" title={t('title')}>
      <div className="-mx-5 overflow-x-auto px-5">
        <table className="w-full min-w-[22rem] text-left">
          <thead>
            <tr className="border-b border-border text-sm text-text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">
                {t('price')}
              </th>
              <th scope="col" className="py-2 pr-4 font-medium">
                {t('from')}
              </th>
              <th scope="col" className="py-2 font-medium">
                {t('until')}
              </th>
            </tr>
          </thead>
          <tbody>
            {pricing.history.map((entry) => (
              <tr key={entry.validFrom} className="border-b border-border/60">
                <td className="py-2 pr-4 font-medium tabular-nums">
                  {entry.amount > 0 ? money(entry.amount) : t('free')}
                </td>
                <td className="py-2 pr-4">{date(entry.validFrom)}</td>
                <td className="py-2">
                  {entry.validTo ? (
                    date(entry.validTo)
                  ) : (
                    <Badge tone="success">{t('current')}</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SectionCard>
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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <PriceEditor key={`${course.id}-${String(pricing.data.amount)}`} pricing={pricing.data} />
        <History pricing={pricing.data} />
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <CourseIncome />
        <Sales pricing={pricing.data} />
      </div>
    </div>
  );
}
