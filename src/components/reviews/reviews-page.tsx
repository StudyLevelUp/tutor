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
import { ChevronLeft, ChevronRight, CornerDownRight, Pencil, Reply, Trash2 } from 'lucide-react';
import { useFormatter, useTranslations } from 'next-intl';
import { useState } from 'react';
import { SectionCard } from '@/components/common/section-card';
import { useEditedCourse } from '@/components/courses/editor/course-frame';
import { useDialogTarget } from '@/lib/use-dialog-target';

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
        <Button type="button" variant="ghost" onClick={onCancel}>
          {tc('cancel')}
        </Button>
        <Button type="submit" loading={saving}>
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
  const format = useFormatter();
  const [editing, setEditing] = useState(false);
  const date = (value: string) => format.dateTime(new Date(value), { dateStyle: 'medium' });
  const edited = review.updatedAt !== review.createdAt;
  return (
    <li className="flex flex-col gap-3 border-b border-border py-4 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <RatingStars
          value={review.rating}
          size="sm"
          label={t('ratingLabel', { rating: review.rating })}
        />
        <span className="font-semibold">{review.reviewerName}</span>
        <span className="text-sm text-text-muted">
          {date(review.createdAt)}
          {edited ? ` · ${t('edited')}` : ''}
        </span>
      </div>
      {review.comment ? (
        <p className="break-words whitespace-pre-line">{review.comment}</p>
      ) : (
        <p className="text-text-muted italic">{t('noComment')}</p>
      )}
      {editing ? (
        <div className="ml-4 border-l-2 border-primary/40 pl-4">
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
        <div className="ml-4 flex flex-col gap-2 rounded-control border-l-2 border-primary/40 bg-surface-muted px-4 py-3">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-primary-hover">
            <CornerDownRight aria-hidden="true" className="size-4" />
            {t('yourReply')}
            <span className="font-normal text-text-muted">· {date(review.reply.updatedAt)}</span>
          </p>
          <p className="break-words whitespace-pre-line">{review.reply.body}</p>
          <div className="flex flex-wrap gap-2">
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
          size="sm"
          className="self-start"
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

  return (
    <div className="flex flex-col gap-6">
      <SectionCard id="reviews-summary-title" title={t('summaryTitle')}>
        {summary.isPending ? (
          <Skeleton className="h-28" />
        ) : summary.isError ? (
          <ErrorState
            title={t('loadError')}
            action={<Button onClick={() => void summary.refetch()}>{tc('retry')}</Button>}
          />
        ) : (
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="flex flex-col items-start gap-1 sm:w-40 sm:items-center">
              <p className="text-4xl font-bold tabular-nums">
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
      </SectionCard>

      <SectionCard id="reviews-list-title" title={t('listTitle')}>
        <div className="flex flex-wrap gap-3">
          <div className="flex flex-col gap-1">
            <Label htmlFor="reviews-rating">{t('filterRating')}</Label>
            <Select
              id="reviews-rating"
              value={rating}
              className="w-44"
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
          <div className="flex flex-col gap-1">
            <Label htmlFor="reviews-replied">{t('filterReplied')}</Label>
            <Select
              id="reviews-replied"
              value={replied}
              className="w-44"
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
            <p className="text-text-muted">{t('noMatches')}</p>
          ) : (
            <EmptyState title={t('emptyTitle')} description={t('emptyText')} />
          )
        ) : (
          <>
            <ul aria-busy={reviews.isFetching} className="flex flex-col">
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
              <nav
                aria-label={t('pages')}
                className="flex items-center justify-between gap-2 border-t border-border pt-3"
              >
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
      </SectionCard>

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
