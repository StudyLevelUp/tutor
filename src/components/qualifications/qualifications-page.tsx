'use client';

import { type TutorAchievementDto, useAchievements, useAchievementsApi } from '@/api/achievements';
import {
  type QualificationDto,
  useQualifications,
  useQualificationsApi,
} from '@/api/qualifications';
import { queryKeys } from '@/api/query-keys';
import { useErrorMessage } from '@/shared/lib/use-error-message';
import { Badge } from '@/ui/components/badge';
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
import { useQueryClient, type UseQueryResult } from '@tanstack/react-query';
import {
  Award,
  BadgeCheck,
  Clock,
  FileCheck,
  GraduationCap,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';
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

function QualificationCard({
  qualification,
  onEdit,
  onDelete,
}: {
  qualification: QualificationDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('qualifications');
  const years = `${String(qualification.startYear)} – ${
    qualification.isCurrentlyStudying ? t('present') : String(qualification.endYear ?? '')
  }`;
  return (
    <article className="flex gap-3 rounded-card border border-border bg-surface p-4 shadow-soft">
      <GraduationCap aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-semibold">{qualification.title}</h3>
        <p className="text-text-muted">
          {[qualification.institution, qualification.fieldOfStudy].filter(Boolean).join(' · ')}
        </p>
        <p className="text-sm text-text-muted">
          {t(`types.${qualification.qualificationType}`)} · {years}
        </p>
        <div className="mt-1 flex flex-wrap gap-2">
          {qualification.verificationStatus === 'VERIFIED' ? (
            <Badge tone="success">
              <BadgeCheck aria-hidden="true" className="size-4" />
              {t('status.VERIFIED')}
            </Badge>
          ) : qualification.verificationStatus === 'PENDING' ? (
            <Badge tone="primary">
              <Clock aria-hidden="true" className="size-4" />
              {t('status.PENDING')}
            </Badge>
          ) : qualification.verificationStatus === 'REJECTED' ? (
            <Badge tone="warning">{t('status.REJECTED')}</Badge>
          ) : null}
          {qualification.documents.length > 0 ? (
            <Badge>
              <FileCheck aria-hidden="true" className="size-4" />
              {t('documentUploaded')}
            </Badge>
          ) : null}
        </div>
      </div>
      <RowMenu label={qualification.title} onEdit={onEdit} onDelete={onDelete} />
    </article>
  );
}

function AchievementCard({
  achievement,
  onEdit,
  onDelete,
}: {
  achievement: TutorAchievementDto;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <article className="flex gap-3 rounded-card border border-border bg-surface p-4 shadow-soft">
      <Award aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-accent" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-semibold">
          {achievement.title}
          {achievement.achievedYear ? (
            <span className="font-normal text-text-muted"> ({achievement.achievedYear})</span>
          ) : null}
        </h3>
        {achievement.description ? (
          <p className="whitespace-pre-line text-text-muted">{achievement.description}</p>
        ) : null}
      </div>
      <RowMenu label={achievement.title} onEdit={onEdit} onDelete={onDelete} />
    </article>
  );
}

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
    <PageContainer size="narrow">
      <PageHeader title={t('title')} description={t('subtitle')} actions={addButton} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="qualifications">{t('tabQualifications')}</TabsTrigger>
          <TabsTrigger value="achievements">{t('tabAchievements')}</TabsTrigger>
        </TabsList>
        <TabsContent value="qualifications" className="mt-4">
          <ListState query={qualifications}>
            {(items) =>
              items.length === 0 ? (
                <EmptyState
                  title={t('emptyQualifications')}
                  description={t('emptyQualificationsText')}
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
                    renderItem={(item) => (
                      <QualificationCard
                        qualification={item}
                        onEdit={() => {
                          setEditingQualification({ item });
                        }}
                        onDelete={() => {
                          askDelete({ kind: 'qualification', id: item.id, title: item.title });
                        }}
                      />
                    )}
                  />
                </>
              )
            }
          </ListState>
        </TabsContent>
        <TabsContent value="achievements" className="mt-4">
          <ListState query={achievements}>
            {(items) =>
              items.length === 0 ? (
                <EmptyState
                  title={t('emptyAchievements')}
                  description={t('emptyAchievementsText')}
                />
              ) : (
                <SortableList
                  items={items}
                  label={t('tabAchievements')}
                  itemLabel={(item) => item.title}
                  onReorder={(ids) => {
                    reorderAchievements.mutate(ids);
                  }}
                  renderItem={(item) => (
                    <AchievementCard
                      achievement={item}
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
