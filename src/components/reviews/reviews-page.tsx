'use client';

import { queryKeys } from '@/api/query-keys';
import { type TutorReviewDto, useReviewsApi } from '@/api/reviews';
import { useCourseInsights } from '@/api/insights';
import { useRunAction } from '@/lib/use-run-action';
import { FieldMessage, Label, Select, Textarea } from '@/ui/components/form-controls';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import { RatingBreakdown, RatingStars } from '@/ui/components/rating';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Pencil, Reply, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { EditorSection } from '@/components/common/section';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { useDialogTarget } from '@/lib/use-dialog-target';
import { useDateFormat } from '@/lib/use-date-format';

const PAGE_SIZE = 10;
const REPLY_MAX = 2000;

type Replied = 'all' | 'unreplied' | 'replied';

function ReplyForm({
  review,
  onCancel,
  onSaved,
}: {
  review: TutorReviewDto;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const t = useTranslations('reviews.reply');
  const tc = useTranslations('common');
  const reviewsApi = useReviewsApi();
  const run = useRunAction();
  const [body, setBody] = useState(review.reply?.body ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const id = `reply-${review.id}`;

  const save = async () => {
    const text = body.trim();
    if (!text) {
      setError(t('required'));
      return;
    }
    if (text.length > REPLY_MAX) {
      setError(t('tooLong', { max: REPLY_MAX }));
      return;
    }
    setSaving(true);
    const saved = await run(async () => reviewsApi.saveReply(review.id, text), t('saved'));
    setSaving(false);
    if (saved) onSaved();
  };

  return (
    <form
      noValidate
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <Label htmlFor={id}>{t('label')}</Label>
      <Textarea
        id={id}
        autoFocus
        rows={3}
        value={body}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
        onChange={(event) => {
          setBody(event.target.value);
          setError(null);
        }}
      />
      {error ? (
        <FieldMessage id={`${id}-error`} tone="error">
          {error}
        </FieldMessage>
      ) : null}
      <FieldMessage id={`${id}-hint`}>
        {t('hint', { count: body.trim().length, max: REPLY_MAX })}
      </FieldMessage>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel}>
          {tc('cancel')}
        </Button>
        <Button type="submit" variant="highlight" loading={saving}>
          {review.reply ? tc('save') : t('post')}
        </Button>
      </div>
    </form>
  );
}

function ReviewItem({
  review,
  onChanged,
  onDeleteReply,
}: {
  review: TutorReviewDto;
  onChanged: () => void;
  onDeleteReply: () => void;
}) {
  const t = useTranslations('reviews');
  const formatDate = useDateFormat();
  const [editing, setEditing] = useState(false);
  const date = (value: string) => formatDate(value, { dateStyle: 'medium' });
  const edited = review.updatedAt !== review.createdAt;
  return (
    <li className="flex flex-col items-start gap-2.5 px-5 py-5 md:px-6">
      <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-ui font-semibold">{review.reviewerName}</span>
        <RatingStars
          value={review.rating}
          size="sm"
          label={t('ratingLabel', { rating: review.rating })}
        />
        <span className="text-sm text-text-muted sm:ml-auto">
          {date(review.createdAt)}
          {edited ? `, ${t('edited')}` : ''}
        </span>
      </div>
      {review.comment ? (
        <p className="max-w-3xl text-ui break-words whitespace-pre-line">{review.comment}</p>
      ) : (
        <p className="text-ui text-text-muted">{t('noComment')}</p>
      )}
      {editing ? (
        <div className="w-full rounded-control bg-surface-muted p-4">
          <ReplyForm
            review={review}
            onCancel={() => {
              setEditing(false);
            }}
            onSaved={() => {
              setEditing(false);
              onChanged();
            }}
          />
        </div>
      ) : review.reply ? (
        <div className="flex w-full flex-col gap-1.5 rounded-control bg-surface-muted px-4 py-3">
          <p className="text-sm font-semibold">
            {t('yourReply')}{' '}
            <span className="font-normal text-text-muted">{date(review.reply.updatedAt)}</span>
          </p>
          <p className="text-ui break-words whitespace-pre-line">{review.reply.body}</p>
          <div className="-ml-3 flex flex-wrap gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setEditing(true);
              }}
            >
              <Pencil aria-hidden="true" className="size-4" />
              {t('editReply')}
            </Button>
            <Button variant="ghost" size="sm" className="text-danger" onClick={onDeleteReply}>
              <Trash2 aria-hidden="true" className="size-4" />
              {t('deleteReply')}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="outline"
          aria-label={`${t('replyButton')}${t('replyTo', { name: review.reviewerName })}`}
          onClick={() => {
            setEditing(true);
          }}
        >
          <Reply aria-hidden="true" className="size-4" />
          {t('replyButton')}
        </Button>
      )}
    </li>
  );
}

/** Reviews of a course with the rating breakdown and public replies (T-INS-01, T-INS-07). */
export function ReviewsPage() {
  const t = useTranslations('reviews');
  const tc = useTranslations('common');
  const reviewsApi = useReviewsApi();
  const course = useEditedCourse();
  const queryClient = useQueryClient();
  const run = useRunAction();
  const [rating, setRating] = useState('');
  const [replied, setReplied] = useState<Replied>('all');
  const [page, setPage] = useState(1);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<TutorReviewDto>();
  const [busy, setBusy] = useState(false);

  const summary = useCourseInsights(course.id);
  const filters = { rating, replied, page };
  const reviews = useQuery({
    queryKey: [...queryKeys.courseReviews(course.id), filters],
    queryFn: () =>
      reviewsApi.list(course.id, {
        page,
        pageSize: PAGE_SIZE,
        ...(rating ? { rating: Number(rating) } : {}),
        ...(replied === 'all' ? {} : { replied: replied === 'replied' }),
      }),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.courseReviews(course.id) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.courseInsights(course.id) });
  };

  const deleteReply = async () => {
    if (!deleting) return;
    setBusy(true);
    const done = await run(async () => {
      await reviewsApi.removeReply(deleting.id);
      return true;
    }, t('reply.deleted'));
    setBusy(false);
    if (done) {
      closeDelete();
      refresh();
    }
  };

  const stars = summary.data?.rating.stars ?? [0, 0, 0, 0, 0];
  const distribution = [5, 4, 3, 2, 1].map((value) => ({
    stars: value,
    count: stars[value - 1] ?? 0,
  }));
  const ratingCount = summary.data?.rating.count ?? 0;
  const filtered = rating !== '' || replied !== 'all';

  // No reviews at all: nothing to sum up or filter.
  if (
    !filtered &&
    ratingCount === 0 &&
    summary.isSuccess &&
    reviews.isSuccess &&
    !reviews.isPlaceholderData &&
    reviews.data.meta.total === 0
  ) {
    return <EmptyState title={t('emptyTitle')} description={t('emptyText')} />;
  }

  return (
    <div className="flex flex-col gap-8">
      <section
        aria-label={t('summaryTitle')}
        className="rounded-card border border-border bg-surface p-5 md:p-6"
      >
        {summary.isPending ? (
          <Skeleton className="h-28" />
        ) : summary.isError ? (
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void summary.refetch()}>{tc('retry')}</Button>}
          />
        ) : (
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col items-start gap-1 sm:w-52">
              <p className="text-[2.75rem] leading-none font-semibold tracking-[-0.03em] tabular-nums">
                {ratingCount ? summary.data.rating.average.toFixed(1) : '–'}
              </p>
              <RatingStars
                value={summary.data.rating.average}
                label={t('averageLabel', {
                  rating: summary.data.rating.average.toFixed(1),
                })}
              />
              <p className="text-sm text-text-muted">{t('count', { count: ratingCount })}</p>
            </div>
            <RatingBreakdown
              className="flex-1"
              distribution={distribution}
              total={ratingCount}
              rowLabel={(value, count) => t('rowLabel', { stars: value, count })}
            />
          </div>
        )}
      </section>

      <EditorSection
        id="reviews-list-title"
        title={
          summary.data && summary.data.unrepliedReviewCount > 0
            ? t('unrepliedTitle', { count: summary.data.unrepliedReviewCount })
            : t('listTitle')
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <div>
              <Label htmlFor="reviews-rating" className="sr-only">
                {t('filterRating')}
              </Label>
              <Select
                id="reviews-rating"
                value={rating}
                className="w-40"
                onChange={(event) => {
                  setRating(event.target.value);
                  setPage(1);
                }}
              >
                <option value="">{t('allRatings')}</option>
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {t('starsOption', { stars: value })}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label htmlFor="reviews-replied" className="sr-only">
                {t('filterReplied')}
              </Label>
              <Select
                id="reviews-replied"
                value={replied}
                className="w-40"
                onChange={(event) => {
                  setReplied(event.target.value as Replied);
                  setPage(1);
                }}
              >
                <option value="all">{t('repliedAll')}</option>
                <option value="unreplied">{t('repliedNo')}</option>
                <option value="replied">{t('repliedYes')}</option>
              </Select>
            </div>
          </div>
        }
      >
        {reviews.isPending ? (
          <div role="status" aria-label={tc('loading')} className="flex flex-col gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        ) : reviews.isError ? (
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void reviews.refetch()}>{tc('retry')}</Button>}
          />
        ) : reviews.data.items.length === 0 ? (
          filtered ? (
            <p className="rounded-card border border-border bg-surface px-5 py-4 text-ui text-text-muted">
              {t('noMatches')}
            </p>
          ) : (
            <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
          )
        ) : (
          <>
            <ul
              aria-busy={reviews.isFetching}
              className="divide-y divide-border rounded-card border border-border bg-surface"
            >
              {reviews.data.items.map((review) => (
                <ReviewItem
                  key={review.id}
                  review={review}
                  onChanged={refresh}
                  onDeleteReply={() => {
                    askDelete(review);
                  }}
                />
              ))}
            </ul>
            {reviews.data.meta.totalPages > 1 ? (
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
                  {t('pageOf', { page, total: reviews.data.meta.totalPages })}
                </span>
                <Button
                  variant="outline"
                  disabled={page >= reviews.data.meta.totalPages}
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
      </EditorSection>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('reply.deleteTitle')}
        description={t('reply.deleteText', { name: deleting?.reviewerName ?? '' })}
        confirmLabel={t('deleteReply')}
        cancelLabel={tc('cancel')}
        loading={busy}
        onConfirm={() => void deleteReply()}
      />
    </div>
  );
}
