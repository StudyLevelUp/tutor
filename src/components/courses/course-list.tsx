'use client';

import {
  type TutorCourseSummaryDto,
  useCoursesApi,
  useStoreCourse,
  useTutorCourses,
} from '@/api/courses';
import { queryKeys } from '@/api/query-keys';
import { CourseThumbnail } from '@/shared/components/course-thumbnail';
import { subjectName } from '@/shared/lib/format';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Link, useRouter } from '@/i18n/navigation';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Input } from '@/ui/components/form-controls';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import {
  Copy,
  EyeOff,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCcw,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { ActionBanner, TABLE_HEAD } from '@/components/common/section';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { COURSE_STATUSES, type CourseStatus } from '@/lib/course-status';
import { routes } from '@/lib/routes';
import { useMoney } from '@/lib/use-money';
import { CourseStatusBadge } from './status-badge';
import { useDateFormat } from '@/lib/use-date-format';

interface Action {
  kind: 'unpublish' | 'delete';
  course: TutorCourseSummaryDto;
}

/** The API deletes only courses that were never published (T-CRS-03). */
function canDelete(course: TutorCourseSummaryDto): boolean {
  return (
    (course.status === 'DRAFT' || course.status === 'CHANGES_REQUESTED') &&
    course.publishedAt === null
  );
}

function RowMenu({
  course,
  onAction,
  onDuplicate,
}: {
  course: TutorCourseSummaryDto;
  onAction: (action: Action) => void;
  onDuplicate: (course: TutorCourseSummaryDto) => void;
}) {
  const t = useTranslations('courses.list');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('actions', { title: course.title })}
        className="inline-flex size-10 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted hover:text-text data-[state=open]:bg-surface-muted"
      >
        <MoreVertical aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem asChild>
          <Link href={routes.course(course.id)}>
            <Pencil aria-hidden="true" />
            {t('edit')}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={() => {
            onDuplicate(course);
          }}
        >
          <Copy aria-hidden="true" />
          {t('duplicate')}
        </DropdownMenuItem>
        {course.status === 'PUBLISHED' ? (
          <DropdownMenuItem
            onSelect={() => {
              onAction({ kind: 'unpublish', course });
            }}
          >
            <EyeOff aria-hidden="true" />
            {t('unpublish')}
          </DropdownMenuItem>
        ) : null}
        {canDelete(course) ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-danger"
              onSelect={() => {
                onAction({ kind: 'delete', course });
              }}
            >
              <Trash2 aria-hidden="true" />
              {t('delete')}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function Rating({ course }: { course: TutorCourseSummaryDto }) {
  const t = useTranslations('courses.list');
  const format = useFormatter();
  if (course.ratingCount === 0) {
    return (
      <span className="text-text-muted">
        <span aria-hidden="true">—</span>
        <span className="sr-only">{t('noRatings')}</span>
      </span>
    );
  }
  const rating = format.number(course.averageRating, { maximumFractionDigits: 1 });
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
      <span className="sr-only">{t('ratingLabel', { rating })}</span>
      <span aria-hidden="true" className="font-semibold tabular-nums">
        {rating}
      </span>
      <span className="text-text-muted tabular-nums">({format.number(course.ratingCount)})</span>
    </span>
  );
}

/** A published course with edits the team has not reviewed yet. */
function PendingReview({ course }: { course: TutorCourseSummaryDto }) {
  const t = useTranslations('courses.list');
  if (!course.requiresReview || (course.status !== 'PUBLISHED' && course.status !== 'UNPUBLISHED'))
    return null;
  return (
    <span className="mt-1.5 flex items-center gap-1.5 text-xs text-warning">
      <RefreshCcw aria-hidden="true" className="size-3.5 shrink-0" />
      {t('pendingReview')}
    </span>
  );
}

/** The list price, or "Free". */
function CoursePrice({ price }: { price: number }) {
  const t = useTranslations('courses.list');
  const money = useMoney();
  return (
    <span className="whitespace-nowrap tabular-nums">{price > 0 ? money(price) : t('free')}</span>
  );
}

/** My courses (T-CRS-06, 07): table on desktop, a compact list on phones. */
export function CourseList() {
  const t = useTranslations('courses.list');
  const tc = useTranslations('common');
  const tStatus = useTranslations('courseStatus');
  const format = useFormatter();
  const formatDate = useDateFormat();
  const locale = useLocale();
  const coursesApi = useCoursesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const storeCourse = useStoreCourse();
  const errorMessage = useErrorMessage();
  const courses = useTutorCourses();
  const [filter, setFilter] = useState<CourseStatus | 'ALL'>('ALL');
  const [query, setQuery] = useState('');
  const [action, setAction] = useState<Action | null>(null);
  const [pending, setPending] = useState(false);

  const duplicate = async (course: TutorCourseSummaryDto) => {
    const toastId = toast.loading(t('duplicating'));
    try {
      const copy = await coursesApi.duplicate(course.id);
      storeCourse(copy);
      toast.success(t('duplicated'), {
        id: toastId,
        action: {
          label: t('openCopy'),
          onClick: () => {
            router.push(routes.course(copy.id));
          },
        },
      });
    } catch (error) {
      toast.error(errorMessage(error), { id: toastId });
    }
  };

  const confirm = async () => {
    if (!action) return;
    setPending(true);
    try {
      if (action.kind === 'unpublish') {
        storeCourse(await coursesApi.unpublish(action.course.id));
        toast.success(t('unpublished'));
      } else {
        await coursesApi.remove(action.course.id);
        queryClient.removeQueries({ queryKey: queryKeys.course(action.course.id) });
        await queryClient.invalidateQueries({ queryKey: queryKeys.courses });
        toast.success(t('deleted'));
      }
      setAction(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPending(false);
    }
  };

  const newButton = (
    <Button asChild>
      <Link href={routes.newCourse}>
        <Plus aria-hidden="true" className="size-5" />
        {t('new')}
      </Link>
    </Button>
  );

  const all = courses.data ?? [];
  /** The longest-waiting course the team sent back: the next thing to do. */
  const toFix = all
    .filter((course) => course.status === 'CHANGES_REQUESTED')
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))[0];
  const counts = new Map<CourseStatus, number>();
  for (const course of all) counts.set(course.status, (counts.get(course.status) ?? 0) + 1);
  const needle = query.trim().toLocaleLowerCase(locale);
  const shown = all.filter(
    (course) =>
      (filter === 'ALL' || course.status === filter) &&
      (needle === '' || course.title.toLocaleLowerCase(locale).includes(needle)),
  );

  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        // With no courses yet the yellow bar below has the button.
        actions={courses.data?.length === 0 ? undefined : newButton}
      />

      {courses.isPending ? (
        <div className="flex flex-col gap-3" role="status" aria-label={tc('loading')}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24 rounded-card" />
          ))}
        </div>
      ) : courses.isError ? (
        <ErrorState
          title={t('loadError')}
          action={<Button onClick={() => void courses.refetch()}>{tc('retry')}</Button>}
        />
      ) : all.length === 0 ? (
        <EmptyState title={t('emptyTitle')} description={t('emptyText')} action={newButton} />
      ) : (
        <>
          {toFix ? (
            <ActionBanner
              title={t('needsChanges', { title: toFix.title })}
              text={t('needsChangesText')}
              action={
                <Button asChild fullWidth="mobile">
                  <Link href={routes.course(toFix.id)}>{t('makeChanges')}</Link>
                </Button>
              }
            />
          ) : null}
          <div className="flex flex-col-reverse gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
            <div className="-mx-4 min-w-0 overflow-x-auto px-4 md:mx-0 md:px-0">
              <div role="group" aria-label={t('filterLabel')} className="flex w-max gap-1">
                {(['ALL', ...COURSE_STATUSES] as const).map((status) => {
                  const count = status === 'ALL' ? all.length : (counts.get(status) ?? 0);
                  if (status !== 'ALL' && count === 0) return null;
                  const on = filter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      aria-pressed={on}
                      onClick={() => {
                        setFilter(status);
                      }}
                      className={cn(
                        'inline-flex min-h-11 items-center gap-1.5 rounded-control border px-3 text-sm whitespace-nowrap transition-colors',
                        on
                          ? 'border-text bg-surface font-semibold text-text'
                          : 'border-transparent text-text hover:bg-surface-muted',
                      )}
                    >
                      {status === 'ALL' ? t('all') : tStatus(status)}
                      <span className="text-sm font-normal text-text-muted tabular-nums">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="relative shrink-0 md:w-96 lg:w-80">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                }}
                placeholder={t('search')}
                aria-label={t('searchLabel')}
                className="pl-9"
              />
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">
              {needle === '' ? t('noneWithStatus') : t('noMatch', { query: query.trim() })}
            </p>
          ) : (
            <>
              {/* Desktop: table */}
              <div className="relative hidden overflow-x-auto rounded-card border border-border bg-surface md:block">
                <table className="w-full text-left">
                  <caption className="sr-only">{t('title')}</caption>
                  <thead className={TABLE_HEAD}>
                    <tr>
                      <th scope="col" className="px-4 py-3">
                        {t('colCourse')}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {t('colStatus')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right">
                        {t('colEnrolments')}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {t('colRating')}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        {t('colUpdated')}
                      </th>
                      <th scope="col" className="w-14 px-2 py-3">
                        <span className="sr-only">{t('colActions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((course) => (
                      <tr key={course.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3.5">
                            <CourseThumbnail
                              url={course.thumbnailUrl}
                              subject={course.subject}
                              seed={course.id}
                              sizes="80px"
                              className="w-16 shrink-0 rounded-chip"
                            />
                            <div className="flex min-w-0 flex-col gap-0.5">
                              <Link
                                href={routes.course(course.id)}
                                className="line-clamp-2 text-ui font-semibold underline-offset-4 hover:underline"
                              >
                                {course.title}
                              </Link>
                              <span className="text-sm text-text-muted">
                                {subjectName(course.subject, locale)},{' '}
                                {t('lessons', { count: course.lessonCount })},{' '}
                                <CoursePrice price={course.price} />
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <CourseStatusBadge status={course.status} />
                          <PendingReview course={course} />
                        </td>
                        <td className="px-4 py-3 text-right text-sm tabular-nums">
                          {format.number(course.enrolmentCount)}
                        </td>
                        <td className="px-4 py-3 text-sm">
                          <Rating course={course} />
                        </td>
                        <td className="px-4 py-3 text-sm whitespace-nowrap text-text-muted">
                          {formatDate(course.updatedAt, { dateStyle: 'medium' })}
                        </td>
                        <td className="px-2 py-3 text-right">
                          <RowMenu
                            course={course}
                            onAction={setAction}
                            onDuplicate={(item) => void duplicate(item)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Phones: a compact list */}
              <ul className="divide-y divide-border rounded-card border border-border bg-surface md:hidden">
                {shown.map((course) => (
                  <li key={course.id} className="flex items-start gap-3 py-3.5 pr-1 pl-3.5">
                    <Link href={routes.course(course.id)} tabIndex={-1} aria-hidden="true">
                      <CourseThumbnail
                        url={course.thumbnailUrl}
                        subject={course.subject}
                        seed={course.id}
                        sizes="64px"
                        className="w-16 shrink-0 rounded-chip"
                      />
                    </Link>
                    <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                      <Link
                        href={routes.course(course.id)}
                        className="line-clamp-2 leading-snug font-semibold"
                      >
                        {course.title}
                      </Link>
                      <p className="text-sm text-text-muted">
                        {course.ratingCount > 0 ? (
                          <>
                            {t('enrolled', { count: course.enrolmentCount })},{' '}
                            <Rating course={course} />
                          </>
                        ) : (
                          <>
                            {t('lessons', { count: course.lessonCount })},{' '}
                            <CoursePrice price={course.price} />
                          </>
                        )}
                      </p>
                      <CourseStatusBadge status={course.status} />
                      <PendingReview course={course} />
                    </div>
                    <RowMenu
                      course={course}
                      onAction={setAction}
                      onDuplicate={(item) => void duplicate(item)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}

      <ConfirmDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={
          action?.kind === 'unpublish'
            ? t('unpublishTitle', { title: action.course.title })
            : t('deleteTitle', { title: action?.course.title ?? '' })
        }
        description={action?.kind === 'unpublish' ? t('unpublishText') : t('deleteText')}
        confirmLabel={action?.kind === 'unpublish' ? t('unpublish') : t('delete')}
        cancelLabel={tc('cancel')}
        loading={pending}
        onConfirm={() => void confirm()}
      />
    </PageContainer>
  );
}
