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
import { RatingStars } from '@/ui/components/rating';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { Copy, EyeOff, MoreVertical, Pencil, Plus, Trash2, Users } from 'lucide-react';
import { useFormatter, useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { COURSE_STATUSES, type CourseStatus } from '@/lib/course-status';
import { routes } from '@/lib/routes';
import { useMoney } from '@/lib/use-money';
import { CourseStatusBadge } from './status-badge';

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
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted"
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
  if (course.ratingCount === 0) return <span className="text-text-muted">{t('noRatings')}</span>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <RatingStars
        value={course.averageRating}
        size="sm"
        label={t('ratingLabel', {
          rating: format.number(course.averageRating, { maximumFractionDigits: 1 }),
        })}
      />
      <span className="text-sm text-text-muted">({format.number(course.ratingCount)})</span>
    </span>
  );
}

/** The list price, or "Free". */
function CoursePrice({ price }: { price: number }) {
  const t = useTranslations('courses.list');
  const money = useMoney();
  return (
    <span className="font-medium whitespace-nowrap text-text tabular-nums">
      {price > 0 ? money(price) : t('free')}
    </span>
  );
}

/** My courses (T-CRS-06, 07): table on desktop, cards on phones. */
export function CourseList() {
  const t = useTranslations('courses.list');
  const tc = useTranslations('common');
  const tStatus = useTranslations('courseStatus');
  const format = useFormatter();
  const locale = useLocale();
  const coursesApi = useCoursesApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const storeCourse = useStoreCourse();
  const errorMessage = useErrorMessage();
  const courses = useTutorCourses();
  const [filter, setFilter] = useState<CourseStatus | 'ALL'>('ALL');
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
  const counts = new Map<CourseStatus, number>();
  for (const course of all) counts.set(course.status, (counts.get(course.status) ?? 0) + 1);
  const shown = filter === 'ALL' ? all : all.filter((course) => course.status === filter);

  return (
    <PageContainer>
      <PageHeader title={t('title')} description={t('subtitle')} actions={newButton} />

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
          <div role="group" aria-label={t('filterLabel')} className="flex flex-wrap gap-2">
            {(['ALL', ...COURSE_STATUSES] as const).map((status) => {
              const count = status === 'ALL' ? all.length : (counts.get(status) ?? 0);
              if (status !== 'ALL' && count === 0) return null;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={filter === status}
                  onClick={() => {
                    setFilter(status);
                  }}
                  className={cn(
                    'inline-flex min-h-11 items-center gap-2 rounded-full border px-4 font-medium transition-colors',
                    filter === status
                      ? 'border-primary bg-primary-soft text-primary-hover'
                      : 'border-border bg-surface hover:bg-surface-muted',
                  )}
                >
                  {status === 'ALL' ? t('all') : tStatus(status)}
                  <span className="text-sm text-text-muted">{count}</span>
                </button>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <p className="rounded-card bg-surface-muted px-4 py-3 text-text-muted">
              {t('noneWithStatus')}
            </p>
          ) : (
            <>
              {/* Desktop: table */}
              <div className="hidden overflow-x-auto rounded-card border border-border bg-surface md:block">
                <table className="w-full text-left">
                  <caption className="sr-only">{t('title')}</caption>
                  <thead className="border-b border-border bg-surface-muted/60 text-sm text-text-muted">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {t('colCourse')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {t('colStatus')}
                      </th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">
                        {t('colEnrolments')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {t('colRating')}
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        {t('colUpdated')}
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">{t('colActions')}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((course) => (
                      <tr key={course.id} className="border-b border-border last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <CourseThumbnail
                              url={course.thumbnailUrl}
                              subject={course.subject}
                              sizes="112px"
                              className="w-28 shrink-0 rounded-control"
                            />
                            <div className="flex min-w-0 flex-col">
                              <Link
                                href={routes.course(course.id)}
                                className="font-semibold underline-offset-4 hover:underline"
                              >
                                {course.title}
                              </Link>
                              <span className="text-sm text-text-muted">
                                {subjectName(course.subject, locale)} ·{' '}
                                {t('lessons', { count: course.lessonCount })} ·{' '}
                                <CoursePrice price={course.price} />
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <CourseStatusBadge status={course.status} />
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {format.number(course.enrolmentCount)}
                        </td>
                        <td className="px-4 py-3">
                          <Rating course={course} />
                        </td>
                        <td className="px-4 py-3 text-sm text-text-muted">
                          {format.dateTime(new Date(course.updatedAt), { dateStyle: 'medium' })}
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

              {/* Phones: cards */}
              <ul className="flex flex-col gap-3 md:hidden">
                {shown.map((course) => (
                  <li
                    key={course.id}
                    className="overflow-hidden rounded-card border border-border bg-surface shadow-soft"
                  >
                    <Link href={routes.course(course.id)} className="block">
                      <CourseThumbnail
                        url={course.thumbnailUrl}
                        subject={course.subject}
                        sizes="100vw"
                      />
                    </Link>
                    <div className="flex items-start gap-2 p-4">
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <CourseStatusBadge status={course.status} className="self-start" />
                        <Link href={routes.course(course.id)} className="font-semibold">
                          {course.title}
                        </Link>
                        <p className="text-sm text-text-muted">
                          {subjectName(course.subject, locale)} ·{' '}
                          {t('lessons', { count: course.lessonCount })} ·{' '}
                          <CoursePrice price={course.price} />
                        </p>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                          <span className="inline-flex items-center gap-1">
                            <Users aria-hidden="true" className="size-4 text-text-muted" />
                            {t('enrolled', { count: course.enrolmentCount })}
                          </span>
                          <Rating course={course} />
                        </div>
                        <p className="text-sm text-text-muted">
                          {t('updated', {
                            date: format.dateTime(new Date(course.updatedAt), {
                              dateStyle: 'medium',
                            }),
                          })}
                        </p>
                      </div>
                      <RowMenu
                        course={course}
                        onAction={setAction}
                        onDuplicate={(item) => void duplicate(item)}
                      />
                    </div>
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
