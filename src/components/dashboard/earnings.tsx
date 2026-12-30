'use client';

import { type CourseEarningsDto, type TutorEarningsDto, type useEarnings } from '@/api/pricing';
import { Link } from '@/i18n/navigation';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { Button } from '@/ui/components/button';
import { Label, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { ErrorState } from '@/ui/components/states';
import { cn } from '@/ui/lib/utils';
import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { niceAxis } from '@/lib/chart-axis';
import { percentChange } from '@/lib/price';
import { routes } from '@/lib/routes';
import { useMoney } from '@/lib/use-money';

const TOP_COURSES = 5;

/** "+12% vs last month" with an icon, so the direction never depends on colour alone. */
function Trend({ current, previous, label }: { current: number; previous: number; label: string }) {
  const t = useTranslations('dashboard.earnings');
  const change = percentChange(current, previous);
  if (change === null) {
    return <span className="text-xs text-text-muted">{t('noComparison', { period: label })}</span>;
  }
  const Icon = change > 0 ? TrendingUp : change < 0 ? TrendingDown : Minus;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs font-medium',
        change > 0 ? 'text-success' : change < 0 ? 'text-danger' : 'text-text-muted',
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {t('change', { change: `${change > 0 ? '+' : ''}${String(change)}`, period: label })}
    </span>
  );
}

function Figure({ label, value, footer }: { label: string; value: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-[0.8125rem] text-text-muted">{label}</dt>
      <dd className="flex min-w-0 flex-col gap-0.5">
        <span className="truncate text-xl font-semibold tracking-tight" data-numeric>
          {value}
        </span>
        {footer}
      </dd>
    </div>
  );
}

/** The four income figures in one row (two by two on phones). */
function Figures({ data }: { data: TutorEarningsDto }) {
  const t = useTranslations('dashboard.earnings');
  const money = useMoney();
  const format = useFormatter();
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 xl:grid-cols-4 xl:gap-0 xl:[&>*:not(:first-child)]:border-l xl:[&>*:not(:first-child)]:border-border xl:[&>*:not(:first-child)]:pl-5 xl:[&>*:not(:last-child)]:pr-4">
      <Figure
        label={t('thisMonth')}
        value={money(data.thisMonth.income)}
        footer={
          <Trend
            current={data.thisMonth.income}
            previous={data.lastMonth.income}
            label={t('lastMonthShort')}
          />
        }
      />
      <Figure
        label={t('thisYear')}
        value={money(data.thisYear.income)}
        footer={
          <Trend
            current={data.thisYear.income}
            previous={data.lastYear.income}
            label={t('lastYearShort')}
          />
        }
      />
      <Figure
        label={t('allTime')}
        value={money(data.allTime.income)}
        footer={
          <span className="text-xs text-text-muted">
            {t('soldCount', { count: data.allTime.sales })}
          </span>
        }
      />
      <Figure
        label={t('salesThisMonth')}
        value={format.number(data.thisMonth.sales)}
        footer={
          <span className="text-xs text-text-muted">
            {t('salesThisYear', { count: data.thisYear.sales })}
          </span>
        }
      />
    </dl>
  );
}

/**
 * Income per month of one year: one hue, bars anchored to the baseline,
 * recessive gridlines. Hover a month for its value; the same numbers are in
 * a table for keyboard, screen-reader and print use.
 */
function IncomeChart({ data }: { data: TutorEarningsDto }) {
  const t = useTranslations('dashboard.earnings.chart');
  const format = useFormatter();
  const money = useMoney();
  const [active, setActive] = useState<number | null>(null);
  const values = data.monthly.map((month) => month.income);
  // The newest month with income is drawn in full blue, the rest lighter.
  const latest = [...data.monthly].reverse().find((month) => month.income > 0)?.month ?? null;
  const { top, step } = niceAxis(Math.max(...values, 0));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);
  const monthName = (month: number, style: 'short' | 'long') =>
    format.dateTime(new Date(Date.UTC(data.year, month - 1, 15)), {
      month: style,
      timeZone: 'UTC',
    });

  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="sr-only">
        {t('title', { year: data.year })}.{' '}
        {t('subtitle', { total: money(data.selectedYear.income) })}
      </figcaption>

      <div aria-hidden="true" className="flex gap-2">
        {/* y axis (amounts in LKR) */}
        <div className="relative h-44 w-10 shrink-0 text-right text-xs text-text-muted tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0"
              style={{ bottom: `${String((tick / top) * 100)}%`, transform: 'translateY(50%)' }}
            >
              {format.number(tick, { notation: 'compact', maximumFractionDigits: 1 })}
            </span>
          ))}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="relative h-44">
            {ticks.map((tick) => (
              <span
                key={tick}
                className={cn(
                  'absolute inset-x-0 border-t',
                  tick === 0 ? 'border-text-muted/50' : 'border-border/70',
                )}
                style={{ bottom: `${String((tick / top) * 100)}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end gap-[2px]">
              {data.monthly.map((month, index) => (
                <div
                  key={month.month}
                  className="relative flex h-full flex-1 items-end"
                  onPointerEnter={() => {
                    setActive(index);
                  }}
                  onPointerLeave={() => {
                    setActive(null);
                  }}
                >
                  <span
                    className={cn(
                      'mx-auto block w-3/5 max-w-7 rounded-t-[4px] transition-opacity',
                      month.month === latest ? 'bg-primary' : 'bg-primary/35',
                      active !== null && active !== index && 'opacity-50',
                    )}
                    style={{
                      height: month.income ? `${String((month.income / top) * 100)}%` : '0',
                    }}
                  />
                  {active === index ? (
                    <span
                      className={cn(
                        'pointer-events-none absolute bottom-full z-10 mb-1 rounded-control bg-text px-2 py-1 text-xs whitespace-nowrap text-surface shadow-raised',
                        // keep the first and last months' tooltips inside the card
                        index < 2 ? 'left-0' : index > 9 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                      )}
                    >
                      {t('tooltip', {
                        month: monthName(month.month, 'long'),
                        income: money(month.income),
                        sales: month.sales,
                      })}
                    </span>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
          {/* x axis: every month on wider screens, every other month on phones */}
          <div className="flex gap-[2px] text-center text-[0.7rem] text-text-muted">
            {data.monthly.map((month, index) => (
              <span
                key={month.month}
                className={cn('min-w-0 flex-1 truncate', index % 2 === 1 && 'max-sm:invisible')}
              >
                {monthName(month.month, 'short')}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-medium text-text underline underline-offset-4 hover:no-underline">
          {t('showTable')}
        </summary>
        <div className="overflow-x-auto">
          <table className="mt-2 w-full max-w-md text-left">
            <caption className="sr-only">{t('title', { year: data.year })}</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-1 pr-4 font-semibold">
                  {t('month')}
                </th>
                <th scope="col" className="py-1 pr-4 text-right font-semibold">
                  {t('sales')}
                </th>
                <th scope="col" className="py-1 text-right font-semibold">
                  {t('income')}
                </th>
              </tr>
            </thead>
            <tbody>
              {data.monthly.map((month) => (
                <tr key={month.month} className="border-b border-border/60">
                  <th scope="row" className="py-1 pr-4 font-normal">
                    {monthName(month.month, 'long')}
                  </th>
                  <td className="py-1 pr-4 text-right tabular-nums">
                    {format.number(month.sales)}
                  </td>
                  <td className="py-1 text-right tabular-nums">{money(month.income)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}

/** The courses sold most often in the selected year, as a ranked list. */
export function TopCoursesCard({ data }: { data: TutorEarningsDto }) {
  const t = useTranslations('dashboard.earnings.top');
  const money = useMoney();
  const top = [...data.courses]
    .filter((course) => course.yearSales > 0)
    .sort((a, b) => b.yearSales - a.yearSales || b.yearIncome - a.yearIncome)
    .slice(0, TOP_COURSES);

  return (
    <section
      aria-labelledby="top-courses-title"
      className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <h2 id="top-courses-title" className="font-semibold">
        {t('title', { year: data.year })}
      </h2>
      {top.length === 0 ? (
        <p className="text-sm text-text-muted">{t('empty')}</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border">
          {top.map((course, index) => (
            <li key={course.courseId} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <span className="w-4 shrink-0 text-sm text-text-muted tabular-nums">{index + 1}</span>
              <Link
                href={routes.pricing(course.courseId)}
                title={money(course.yearIncome)}
                className="min-w-0 flex-1 truncate text-sm font-medium underline-offset-4 hover:underline"
              >
                {course.title}
              </Link>
              <span className="shrink-0 text-xs text-text-muted tabular-nums">
                {t('sold', { count: course.yearSales })}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Share({ value, total }: { value: number; total: number }) {
  const format = useFormatter();
  const share = total > 0 ? value / total : 0;
  return (
    <span className="flex items-center justify-end gap-2">
      <span className="hidden h-1.5 w-16 rounded-full bg-surface-muted lg:block" aria-hidden="true">
        <span
          className="block h-full rounded-full bg-chart"
          style={{ width: `${String(share * 100)}%` }}
        />
      </span>
      <span className="w-10 text-right tabular-nums">
        {format.number(share, { style: 'percent', maximumFractionDigits: 0 })}
      </span>
    </span>
  );
}

/** Income and sales of every course: a table on wider screens, cards on phones. */
export function IncomeByCourseCard({ data }: { data: TutorEarningsDto }) {
  const t = useTranslations('dashboard.earnings.byCourse');
  const td = useTranslations('dashboard');
  const money = useMoney();
  const format = useFormatter();
  const total = data.selectedYear.income;
  const price = (course: CourseEarningsDto) =>
    course.currentPrice > 0 ? money(course.currentPrice) : t('free');

  if (data.courses.length === 0) return null;

  return (
    <section
      aria-labelledby="by-course-title"
      className="flex min-w-0 flex-col gap-3 rounded-card border border-border bg-surface p-5"
    >
      <h2 id="by-course-title" className="font-semibold">
        {t('title', { year: data.year })}
      </h2>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-[0.8125rem] text-text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">
                {t('course')}
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                {t('price')}
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                {t('sales', { year: data.year })}
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                {t('income', { year: data.year })}
              </th>
              <th scope="col" className="py-2 pr-4 text-right font-medium">
                {t('share')}
              </th>
              <th scope="col" className="py-2 text-right font-medium">
                {t('allTime')}
              </th>
            </tr>
          </thead>
          <tbody>
            {data.courses.map((course) => (
              <tr key={course.courseId} className="border-b border-border/60">
                <th scope="row" className="py-2 pr-4 font-normal">
                  <Link
                    href={routes.pricing(course.courseId)}
                    className="flex min-w-0 items-center gap-3 underline-offset-4 hover:underline"
                  >
                    <CourseThumbnail
                      url={course.thumbnailUrl}
                      subject={course.subject}
                      sizes="64px"
                      className="w-14 shrink-0 rounded-md"
                    />
                    <span className="line-clamp-1 text-sm font-medium">{course.title}</span>
                  </Link>
                </th>
                <td className="py-2 pr-4 text-right whitespace-nowrap tabular-nums">
                  {price(course)}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">
                  {format.number(course.yearSales)}
                </td>
                <td className="py-2 pr-4 text-right font-medium whitespace-nowrap tabular-nums">
                  {money(course.yearIncome)}
                </td>
                <td className="py-2 pr-4">
                  <Share value={course.yearIncome} total={total} />
                </td>
                <td className="py-2 text-right whitespace-nowrap text-text-muted tabular-nums">
                  {money(course.income)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-3 md:hidden">
        {data.courses.map((course) => (
          <li key={course.courseId} className="rounded-control border border-border p-3">
            <Link
              href={routes.pricing(course.courseId)}
              className="flex items-center gap-3 font-medium underline-offset-4 hover:underline"
            >
              <CourseThumbnail
                url={course.thumbnailUrl}
                subject={course.subject}
                sizes="64px"
                className="w-14 shrink-0 rounded-md"
              />
              <span className="line-clamp-2">{course.title}</span>
            </Link>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-text-muted">{t('price')}</dt>
                <dd className="tabular-nums">{price(course)}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t('sales', { year: data.year })}</dt>
                <dd className="tabular-nums">{format.number(course.yearSales)}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t('income', { year: data.year })}</dt>
                <dd className="font-medium tabular-nums">{money(course.yearIncome)}</dd>
              </div>
              <div>
                <dt className="text-text-muted">{t('allTime')}</dt>
                <dd className="tabular-nums">{money(course.income)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
      <Link
        href={routes.courses}
        className="self-start text-sm font-medium text-text underline underline-offset-4 hover:no-underline"
      >
        {td('allCourses')}
      </Link>
    </section>
  );
}

/**
 * The income card: title, year picker, the four figures, the monthly chart and
 * its table. The dashboard owns the year so the other income cards follow it.
 */
export function IncomeCard({
  earnings,
  onYearChange,
}: {
  earnings: ReturnType<typeof useEarnings>;
  onYearChange: (year: number) => void;
}) {
  const t = useTranslations('dashboard.earnings');
  const tc = useTranslations('common');

  return (
    <section
      aria-labelledby="earnings-title"
      className="flex min-w-0 flex-col gap-5 rounded-card border border-border bg-surface p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-0.5">
          <h2 id="earnings-title" className="font-semibold">
            {t('title')}
          </h2>
          <p className="text-sm text-text-muted">{t('subtitle')}</p>
        </div>
        {earnings.data ? (
          <div className="shrink-0">
            <Label htmlFor="earnings-year" className="sr-only">
              {t('year')}
            </Label>
            <Select
              id="earnings-year"
              className="h-9 w-24"
              value={String(earnings.data.year)}
              onChange={(event) => {
                onYearChange(Number(event.target.value));
              }}
            >
              {earnings.data.availableYears.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </div>
        ) : null}
      </div>

      {earnings.isPending ? (
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
          <Skeleton className="h-16 rounded-control" />
          <Skeleton className="h-52 rounded-control" />
        </div>
      ) : earnings.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void earnings.refetch()}>{tc('retry')}</Button>}
        />
      ) : (
        <div
          className={cn(
            'flex flex-col gap-5 transition-opacity',
            earnings.isPlaceholderData && 'opacity-60',
          )}
          aria-busy={earnings.isPlaceholderData}
        >
          <Figures data={earnings.data} />
          <IncomeChart data={earnings.data} />
          <p className="-mt-2 text-xs text-text-muted">{t('footnote')}</p>
        </div>
      )}
    </section>
  );
}
