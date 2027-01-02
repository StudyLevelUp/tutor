'use client';

import { type CourseReportDto, type ReportTargetDto, useReportsApi } from '@/api/reports';
import { queryKeys } from '@/api/query-keys';
import { Link } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { Label, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useCourseInsights } from '@/api/insights';
import { ActionBanner, StatusDot, TABLE_HEAD } from '@/components/common/section';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { routes } from '@/lib/routes';
import { useDateFormat } from '@/lib/use-date-format';

const PAGE_SIZE = 50;
const STATUSES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'] as const;
type Status = (typeof STATUSES)[number];

const STATUS_TONE = {
  OPEN: 'warning',
  IN_REVIEW: 'ink',
  RESOLVED: 'success',
  DISMISSED: 'neutral',
} as const;

/** Where the tutor fixes what was reported. */
function targetHref(courseId: string, target: ReportTargetDto): string | null {
  switch (target.type) {
    case 'LESSON':
      return routes.lesson(courseId, target.id);
    case 'QUIZ_QUESTION':
      return target.quizId ? `${routes.quiz(courseId, target.quizId)}?question=${target.id}` : null;
    case 'PAST_PAPER_QUESTION':
      return target.lessonId
        ? `${routes.lesson(courseId, target.lessonId)}#lesson-ppq-title`
        : null;
  }
}

/** Reports about the same thing next to each other, in order of each one's newest report. */
function groupReports(reports: CourseReportDto[]): CourseReportDto[] {
  const groups = new Map<string, CourseReportDto[]>();
  for (const report of reports) {
    const key = `${report.target.type}:${report.target.id}`;
    groups.set(key, [...(groups.get(key) ?? []), report]);
  }
  return [...groups.values()].flat();
}

function TargetLink({ courseId, target }: { courseId: string; target: ReportTargetDto }) {
  const href = targetHref(courseId, target);
  if (!href) return <span className="font-semibold break-words">{target.label}</span>;
  return (
    <Link
      href={href}
      className="font-semibold break-words underline underline-offset-4 hover:no-underline"
    >
      {target.label}
    </Link>
  );
}

/** Problems students reported in a course, grouped by lesson or question (T-INS-06). */
export function ReportsPage() {
  const t = useTranslations('reports');
  const tc = useTranslations('common');
  const formatDate = useDateFormat();
  const reportsApi = useReportsApi();
  const course = useEditedCourse();
  const [status, setStatus] = useState<Status | ''>('');
  const [page, setPage] = useState(1);
  const reports = useQuery({
    queryKey: [...queryKeys.courseReports(course.id), { status, page }],
    queryFn: () =>
      reportsApi.list(course.id, { page, pageSize: PAGE_SIZE, ...(status ? { status } : {}) }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  /** No reports at all, so nothing to filter. */
  const noReports =
    status === '' &&
    reports.isSuccess &&
    !reports.isPlaceholderData &&
    reports.data.items.length === 0;
  const insights = useCourseInsights(course.id);
  const openCount = insights.data?.openReportCount ?? 0;
  const firstOpen = reports.data?.items.find((report) => report.status === 'OPEN')?.target;
  const firstHref = firstOpen ? targetHref(course.id, firstOpen) : null;
  const date = (value: string) => formatDate(value, { dateStyle: 'medium' });

  return (
    <div className="flex flex-col gap-5">
      {openCount > 0 ? (
        <ActionBanner
          title={t('openTitle', { count: openCount })}
          text={t('openText')}
          action={
            firstOpen && firstHref ? (
              <Button asChild fullWidth="mobile">
                <Link href={firstHref} className="max-w-full">
                  <span className="truncate">{t('check', { name: firstOpen.label })}</span>
                </Link>
              </Button>
            ) : undefined
          }
        />
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-ui text-text-muted">{t('intro')}</p>
        {noReports ? null : (
          <div>
            <Label htmlFor="reports-status" className="sr-only">
              {t('filter')}
            </Label>
            <Select
              id="reports-status"
              value={status}
              className="w-48"
              onChange={(event) => {
                setStatus(event.target.value as Status | '');
                setPage(1);
              }}
            >
              <option value="">{t('allStatuses')}</option>
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {t(`status.${value}`)}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      {reports.isPending ? (
        <div role="status" aria-label={tc('loading')} className="flex flex-col gap-3">
          <Skeleton className="h-28 rounded-card" />
          <Skeleton className="h-28 rounded-card" />
        </div>
      ) : reports.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void reports.refetch()}>{tc('retry')}</Button>}
        />
      ) : reports.data.items.length === 0 ? (
        status ? (
          <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
            {t('noMatches')}
          </p>
        ) : (
          <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
        )
      ) : (
        <>
          <div
            aria-busy={reports.isFetching}
            className="relative hidden overflow-x-auto rounded-card border border-border bg-surface md:block"
          >
            <table className="w-full text-left text-sm">
              <caption className="sr-only">{t('metaTitle')}</caption>
              <thead className={TABLE_HEAD}>
                <tr>
                  {(['where', 'wrote', 'problem', 'reported', 'filter'] as const).map((column) => (
                    <th key={column} scope="col" className="px-5 py-3">
                      {t(column)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {groupReports(reports.data.items).map((report) => (
                  <tr key={report.id} className="border-b border-border align-top last:border-0">
                    <th scope="row" className="w-1/4 px-5 py-3.5 font-normal">
                      <TargetLink courseId={course.id} target={report.target} />
                      <span className="block text-[0.8125rem] text-text-muted">
                        {t(`target.${report.target.type}`)}
                      </span>
                    </th>
                    <td className="px-5 py-3.5 break-words whitespace-pre-line">
                      {report.description}
                    </td>
                    <td className="px-5 py-3.5 text-text-muted">
                      {t(`category.${report.category}`)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-text-muted">
                      {date(report.createdAt)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <StatusDot tone={STATUS_TONE[report.status]}>
                        {t(`status.${report.status}`)}
                      </StatusDot>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Phones: the same reports as a list. */}
          <ul
            aria-busy={reports.isFetching}
            className="divide-y divide-border rounded-card border border-border bg-surface md:hidden"
          >
            {groupReports(reports.data.items).map((report) => (
              <li key={report.id} className="flex flex-col gap-1.5 px-4 py-4 text-ui">
                <TargetLink courseId={course.id} target={report.target} />
                <span className="text-sm text-text-muted">
                  {[
                    t(`target.${report.target.type}`),
                    t(`category.${report.category}`),
                    date(report.createdAt),
                  ].join(', ')}
                </span>
                <p className="break-words whitespace-pre-line">{report.description}</p>
                <StatusDot tone={STATUS_TONE[report.status]}>
                  {t(`status.${report.status}`)}
                </StatusDot>
              </li>
            ))}
          </ul>
          {reports.data.meta.totalPages > 1 ? (
            <nav aria-label={t('pages')} className="flex items-center justify-between gap-2">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => {
                  setPage(page - 1);
                }}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
                {t('previous')}
              </Button>
              <span className="text-sm text-text-muted">
                {t('pageOf', { page, total: reports.data.meta.totalPages })}
              </span>
              <Button
                variant="outline"
                disabled={page >= reports.data.meta.totalPages}
                onClick={() => {
                  setPage(page + 1);
                }}
              >
                {t('next')}
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </nav>
          ) : null}
        </>
      )}
      <p className="text-sm text-text-muted">{t('privacy')}</p>
    </div>
  );
}
