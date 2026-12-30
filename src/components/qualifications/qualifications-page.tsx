'use client';

import { type TutorAchievementDto, useAchievements, useAchievementsApi } from '@/api/achievements';
import {
  type QualificationDto,
  useQualifications,
  useQualificationsApi,
} from '@/api/qualifications';
import { queryKeys } from '@/api/query-keys';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Button } from '@/ui/components/button';
import { ConfirmDialog } from '@/ui/components/confirm-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/ui/components/dropdown-menu';
import { Skeleton } from '@/ui/components/skeleton';
import { EmptyState, ErrorState } from '@/ui/components/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/ui/components/tabs';
import { toast } from '@/ui/components/toaster';
import { cn } from '@/ui/lib/utils';
import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import { FileCheck, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
import { StatusDot } from '@/components/common/section';
import { SortableList } from '@/components/common/sortable-list';
import { PageContainer, PageHeader } from '@/components/shell/page-header';
import { AchievementDialog } from './achievement-dialog';
import { QualificationDialog } from './qualification-dialog';
import { useReorder } from './use-reorder';
import { useDialogTarget } from '@/lib/use-dialog-target';

function RowMenu({
  label,
  onEdit,
  onDelete,
}: {
  label: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('qualifications');
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('actions', { name: label })}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted"
      >
        <MoreVertical aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil aria-hidden="true" />
          {t('edit')}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDelete} className="text-danger">
          <Trash2 aria-hidden="true" />
          {t('delete')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const STATUS_TONE = {
  VERIFIED: 'success',
  PENDING: 'ink',
  REJECTED: 'warning',
  UNVERIFIED: 'neutral',
} as const;

/** Our team can't confirm it yet: refused, or no document to check. */
function needsWork(item: QualificationDto): boolean {
  return (
    item.verificationStatus === 'REJECTED' ||
    (item.verificationStatus === 'UNVERIFIED' && item.documents.length === 0)
  );
}

function QualificationRow({
  qualification,
  isNext,
  handle,
  onEdit,
  onDelete,
}: {
  qualification: QualificationDto;
  /** The next one to complete: marked in yellow. */
  isNext: boolean;
  handle: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('qualifications');
  const years = qualification.isCurrentlyStudying
    ? t('yearsNow', { start: String(qualification.startYear) })
    : qualification.endYear && qualification.endYear !== qualification.startYear
      ? t('years', { start: String(qualification.startYear), end: String(qualification.endYear) })
      : String(qualification.startYear);
  const status = qualification.verificationStatus;
  const hasDocument = qualification.documents.length > 0;
  return (
    <article
      className={cn(
        'flex items-center gap-2 border-b border-border py-3.5 pr-2 pl-2 md:pl-3',
        isNext && 'bg-highlight',
      )}
    >
      {handle}
      <div className="flex min-w-0 flex-1 flex-col gap-2 pl-1 lg:flex-row lg:items-center lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-ui font-semibold break-words">{qualification.title}</h2>
          <p className={cn('text-sm', !isNext && 'text-text-muted')}>
            {[
              t(`types.${qualification.qualificationType}`),
              qualification.institution,
              qualification.fieldOfStudy,
            ]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
        <span className="text-sm tabular-nums lg:w-32">{years}</span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <StatusDot tone={STATUS_TONE[status]} className="lg:w-28">
            {t(`status.${status}`)}
          </StatusDot>
          <div className="lg:w-44">
            {isNext ? (
              <Button className="w-full" onClick={onEdit}>
                {hasDocument ? t('edit') : t('documentAdd')}
              </Button>
            ) : hasDocument ? (
              <span className="inline-flex items-center gap-2 text-sm">
                <FileCheck aria-hidden="true" className="size-4" />
                {t('documentUploaded')}
              </span>
            ) : null}
          </div>
        </div>
      </div>
      <RowMenu label={qualification.title} onEdit={onEdit} onDelete={onDelete} />
    </article>
  );
}

function AchievementRow({
  achievement,
  handle,
  onEdit,
  onDelete,
}: {
  achievement: TutorAchievementDto;
  handle: ReactNode;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex items-center gap-2 border-b border-border py-3.5 pr-2 pl-2 md:pl-3">
      {handle}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pl-1">
        <h2 className="text-ui font-semibold break-words">
          {achievement.title}
          {achievement.achievedYear ? (
            <span className="font-normal text-text-muted"> ({achievement.achievedYear})</span>
          ) : null}
        </h2>
        {achievement.description ? (
          <p className="text-sm whitespace-pre-line text-text-muted">{achievement.description}</p>
        ) : null}
      </div>
      <RowMenu label={achievement.title} onEdit={onEdit} onDelete={onDelete} />
    </article>
  );
}

/** Rows joined in one card; the card draws the last line itself. */
const LIST =
  'gap-0 overflow-hidden rounded-card border border-border bg-surface [&>li:last-child>article]:border-0';

/** Skeleton, error or the list itself. */
function ListState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T[]>;
  children: (items: T[]) => ReactNode;
}) {
  const t = useTranslations('qualifications');
  const tc = useTranslations('common');
  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3" role="status" aria-label={tc('loading')}>
        <Skeleton className="h-28 rounded-card" />
        <Skeleton className="h-28 rounded-card" />
      </div>
    );
  }
  if (query.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void query.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  return children(query.data);
}

type Editing<T> = { item: T | null } | null;

/** Qualifications and achievements (T-QUA-01..09). */
export function QualificationsPage() {
  const t = useTranslations('qualifications');
  const tc = useTranslations('common');
  const qualificationsApi = useQualificationsApi();
  const achievementsApi = useAchievementsApi();
  const queryClient = useQueryClient();
  const errorMessage = useErrorMessage();
  const qualifications = useQualifications();
  const achievements = useAchievements();
  const [tab, setTab] = useState('qualifications');
  const [editingQualification, setEditingQualification] = useState<Editing<QualificationDto>>(null);
  const [editingAchievement, setEditingAchievement] = useState<Editing<TutorAchievementDto>>(null);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<{
    kind: 'qualification' | 'achievement';
    id: string;
    title: string;
  }>();
  const [deletePending, setDeletePending] = useState(false);

  const reorderQualifications = useReorder<QualificationDto>(
    queryKeys.qualifications,
    (orderedIds) => qualificationsApi.reorder(orderedIds),
  );
  const reorderAchievements = useReorder<TutorAchievementDto>(
    queryKeys.achievements,
    (orderedIds) => achievementsApi.reorder(orderedIds),
  );

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeletePending(true);
    try {
      if (deleting.kind === 'qualification') {
        await qualificationsApi.remove(deleting.id);
        await queryClient.invalidateQueries({ queryKey: queryKeys.qualifications });
      } else {
        await achievementsApi.remove(deleting.id);
        await queryClient.invalidateQueries({ queryKey: queryKeys.achievements });
      }
      toast.success(t('deleted'));
      closeDelete();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setDeletePending(false);
    }
  };

  const tabEmpty = (tab === 'qualifications' ? qualifications : achievements).data?.length === 0;
  const addButton =
    tab === 'qualifications' ? (
      <Button
        onClick={() => {
          setEditingQualification({ item: null });
        }}
      >
        <Plus aria-hidden="true" className="size-5" />
        {t('addQualification')}
      </Button>
    ) : (
      <Button
        onClick={() => {
          setEditingAchievement({ item: null });
        }}
      >
        <Plus aria-hidden="true" className="size-5" />
        {t('addAchievement')}
      </Button>
    );

  return (
    <PageContainer>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        // On an empty tab the yellow bar has the button.
        actions={tabEmpty ? undefined : addButton}
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="qualifications">
            {t('tabQualifications')}
            {qualifications.data?.length ? (
              <span className="ml-1.5 text-text-muted">{qualifications.data.length}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="achievements">
            {t('tabAchievements')}
            {achievements.data?.length ? (
              <span className="ml-1.5 text-text-muted">{achievements.data.length}</span>
            ) : null}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="qualifications" className="mt-6">
          <ListState query={qualifications}>
            {(items) =>
              items.length === 0 ? (
                <EmptyState
                  title={t('emptyQualifications')}
                  description={t('emptyQualificationsText')}
                  action={addButton}
                />
              ) : (
                <>
                  <p className="mb-3 text-sm text-text-muted">{t('orderHint')}</p>
                  <SortableList
                    items={items}
                    label={t('tabQualifications')}
                    itemLabel={(item) => item.title}
                    onReorder={(ids) => {
                      reorderQualifications.mutate(ids);
                    }}
                    handleInside
                    className={LIST}
                    renderItem={(item, _index, handle) => (
                      <QualificationRow
                        qualification={item}
                        isNext={item.id === items.find(needsWork)?.id}
                        handle={handle}
                        onEdit={() => {
                          setEditingQualification({ item });
                        }}
                        onDelete={() => {
                          askDelete({ kind: 'qualification', id: item.id, title: item.title });
                        }}
                      />
                    )}
                  />
                  <p className="mt-3 text-sm text-text-muted">{t('documentsPrivate')}</p>
                </>
              )
            }
          </ListState>
        </TabsContent>
        <TabsContent value="achievements" className="mt-6">
          <ListState query={achievements}>
            {(items) =>
              items.length === 0 ? (
                <EmptyState
                  title={t('emptyAchievements')}
                  description={t('emptyAchievementsText')}
                  action={addButton}
                />
              ) : (
                <SortableList
                  items={items}
                  label={t('tabAchievements')}
                  itemLabel={(item) => item.title}
                  onReorder={(ids) => {
                    reorderAchievements.mutate(ids);
                  }}
                  handleInside
                  className={LIST}
                  renderItem={(item, _index, handle) => (
                    <AchievementRow
                      achievement={item}
                      handle={handle}
                      onEdit={() => {
                        setEditingAchievement({ item });
                      }}
                      onDelete={() => {
                        askDelete({ kind: 'achievement', id: item.id, title: item.title });
                      }}
                    />
                  )}
                />
              )
            }
          </ListState>
        </TabsContent>
      </Tabs>

      <QualificationDialog
        open={editingQualification !== null}
        qualification={editingQualification?.item ?? null}
        onOpenChange={(open) => {
          if (!open) setEditingQualification(null);
        }}
      />
      <AchievementDialog
        open={editingAchievement !== null}
        achievement={editingAchievement?.item ?? null}
        onOpenChange={(open) => {
          if (!open) setEditingAchievement(null);
        }}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('deleteTitle', { name: deleting?.title ?? '' })}
        description={deleting?.kind === 'qualification' ? t('deleteQualificationText') : undefined}
        confirmLabel={t('delete')}
        cancelLabel={tc('cancel')}
        loading={deletePending}
        onConfirm={() => void confirmDelete()}
      />
    </PageContainer>
  );
}
