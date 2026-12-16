'use client';

import { type CourseReportDto, type ReportTargetDto, useReportsApi } from '@/api/reports';
import { queryKeys } from '@/api/query-keys';
import { Link } from '@/i18n/navigation';
import { Badge } from '@/ui/components/badge';
import { Button } from '@/ui/components/button';
import { Label, Select } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
  ListChecks,
  PlayCircle,
} from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { routes } from '@/lib/routes';

const PAGE_SIZE = 50;
const STATUSES = ['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED'] as const;
type Status = (typeof STATUSES)[number];

const STATUS_TONE = {
  OPEN: 'warning',
  IN_REVIEW: 'primary',
  RESOLVED: 'success',
  DISMISSED: 'neutral',
} as const;

const TARGET_ICON = {
  LESSON: PlayCircle,
  QUIZ_QUESTION: ListChecks,
  PAST_PAPER_QUESTION: FileQuestion,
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

interface Group {
  key: string;
  target: ReportTargetDto;
  reports: CourseReportDto[];
}

/** Reports grouped by what they are about, in order of each group's newest report. */
function groupReports(reports: CourseReportDto[]): Group[] {
  const groups = new Map<string, Group>();
  for (const report of reports) {
    const key = `${report.target.type}:${report.target.id}`;
    const group = groups.get(key) ?? { key, target: report.target, reports: [] };
    group.reports.push(report);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Problems students reported in a course, grouped by lesson or question (T-INS-06). */
export function ReportsPage() {
  const t = useTranslations('reports');
  const tc = useTranslations('common');
  const format = useFormatter();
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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <p className="max-w-2xl text-text-muted">{t('intro')}</p>
        <div className="flex flex-col gap-1">
          <Label htmlFor="reports-status">{t('filter')}</Label>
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
          <p className="text-text-muted">{t('noMatches')}</p>
        ) : (
          <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
        )
      ) : (
        <>
          <ul aria-busy={reports.isFetching} className="flex flex-col gap-4">
            {groupReports(reports.data.items).map((group) => {
              const Icon = TARGET_ICON[group.target.type];
              const href = targetHref(course.id, group.target);
              const headingId = `report-group-${group.key.replace(':', '-')}`;
              return (
                <li key={group.key}>
                  <section
                    aria-labelledby={headingId}
                    className="flex flex-col gap-3 rounded-card border border-border bg-surface p-5 shadow-soft"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 gap-3">
                        <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
                        <div className="flex min-w-0 flex-col">
                          <span className="text-sm text-text-muted">
                            {t(`target.${group.target.type}`)}
                          </span>
                          <h2 id={headingId} className="font-semibold break-words">
                            {group.target.label}
                          </h2>
                        </div>
                      </div>
                      {href ? (
                        <Button asChild variant="outline" size="sm">
                          <Link href={href} aria-label={`${t('open')}: ${group.target.label}`}>
                            {t('open')}
                            <ArrowRight aria-hidden="true" className="size-4" />
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                    <ul className="flex flex-col divide-y divide-border">
                      {group.reports.map((report) => (
                        <li
                          key={report.id}
                          className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge tone="neutral">{t(`category.${report.category}`)}</Badge>
                            <Badge tone={STATUS_TONE[report.status]}>
                              {t(`status.${report.status}`)}
                            </Badge>
                            <span className="text-sm text-text-muted">
                              {format.dateTime(new Date(report.createdAt), { dateStyle: 'medium' })}
                            </span>
                          </div>
                          <p className="break-words whitespace-pre-line">{report.description}</p>
                        </li>
                      ))}
                    </ul>
                  </section>
                </li>
              );
            })}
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
