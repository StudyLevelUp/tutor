'use client';

import { type SyllabusUnitDto, useSyllabus } from '@/api/catalog';
import {
  type CurriculumDto,
  type TutorLessonSummaryDto,
  type TutorSubunitDto,
  type TutorUnitDto,
  useCurriculum,
  useCurriculumApi,
  useStoreCurriculum,
} from '@/api/curriculum';
import { queryKeys } from '@/api/query-keys';
import { useLessonsApi } from '@/api/lessons';
import { useRunAction } from '@/lib/use-run-action';
import { Link, useRouter } from '@/i18n/navigation';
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
import { useQueryClient } from '@tanstack/react-query';
import {
  ChevronRight,
  FileText,
  MoreVertical,
  Pencil,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { SortableList } from '@/components/common/sortable-list';
import { useEditRules, useEditedCourse } from '@/components/courses/editor/course-frame';
import { formatClock } from '@/lib/clock';
import { routes } from '@/lib/routes';
import { EditNotice } from './edit-notice';
import { InlineRename } from './inline-rename';
import { FreePreviewBadge, VideoBadge, VisibilityBadge } from './lesson-badges';
import { SectionDialog, type SectionValues } from './section-dialog';
import { SyllabusTag } from './syllabus-select';
import { useDialogTarget } from '@/lib/use-dialog-target';

type DialogState =
  | { kind: 'unit'; unit: TutorUnitDto | null }
  | { kind: 'subunit'; unit: TutorUnitDto; subunit: TutorSubunitDto | null }
  | { kind: 'lesson'; subunit: TutorSubunitDto };

type DeleteState =
  | { kind: 'unit'; unit: TutorUnitDto }
  | { kind: 'subunit'; subunit: TutorSubunitDto }
  | { kind: 'lesson'; lesson: TutorLessonSummaryDto };

function RowMenu({
  label,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  label: string;
  canEdit: boolean;
  canDelete: boolean;
  onEdit?: () => void;
  onDelete: () => void;
}) {
  const t = useTranslations('curriculum');
  if (!(canEdit && onEdit) && !canDelete) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('actions', { name: label })}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-control text-text-muted hover:bg-surface-muted"
      >
        <MoreVertical aria-hidden="true" className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canEdit && onEdit ? (
          <DropdownMenuItem onSelect={onEdit}>
            <Pencil aria-hidden="true" />
            {t('editDetails')}
          </DropdownMenuItem>
        ) : null}
        {canDelete ? (
          <DropdownMenuItem onSelect={onDelete} className="text-danger">
            <Trash2 aria-hidden="true" />
            {t('delete')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function LessonRow({
  courseId,
  lesson,
  number,
  onRename,
  onDelete,
}: {
  courseId: string;
  lesson: TutorLessonSummaryDto;
  number: string;
  onRename: (title: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  return (
    <div className="-mx-2 flex items-start gap-2 rounded-control px-2 py-1.5 transition-colors hover:bg-surface-muted/70">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
        <InlineRename
          value={lesson.title}
          label={lesson.title}
          disabled={!rules.canEdit}
          onSave={onRename}
        >
          <Link
            href={routes.lesson(courseId, lesson.id)}
            className="group block py-2.5 font-medium [overflow-wrap:break-word] underline-offset-4 hover:underline md:py-0"
          >
            <span className="text-text-muted tabular-nums">{number}</span> {lesson.title}
            <ChevronRight
              aria-hidden="true"
              className="ml-0.5 hidden size-4 align-[-0.15em] text-text-muted transition-transform group-hover:translate-x-0.5 md:inline"
            />
          </Link>
        </InlineRename>
        <div className="flex flex-wrap items-center gap-1.5 text-sm text-text-muted">
          <VisibilityBadge visibility={lesson.visibility} />
          <VideoBadge status={lesson.videoStatus} />
          {lesson.isFreePreview ? <FreePreviewBadge /> : null}
          {lesson.durationSeconds ? (
            <span className="tabular-nums">{formatClock(lesson.durationSeconds)}</span>
          ) : null}
          {lesson.pastPaperQuestionCount > 0 ? (
            <span className="inline-flex items-center gap-1">
              <ScrollText aria-hidden="true" className="size-4" />
              {t('ppqCount', { count: lesson.pastPaperQuestionCount })}
            </span>
          ) : null}
          {lesson.attachmentCount > 0 ? (
            <span className="inline-flex items-center gap-1">
              <FileText aria-hidden="true" className="size-4" />
              {t('fileCount', { count: lesson.attachmentCount })}
            </span>
          ) : null}
        </div>
      </div>
      <RowMenu
        label={lesson.title}
        canEdit={false}
        canDelete={rules.canRestructure}
        onDelete={onDelete}
      />
    </div>
  );
}

function SubunitBlock({
  courseId,
  subunit,
  number,
  actions,
}: {
  courseId: string;
  subunit: TutorSubunitDto;
  number: string;
  actions: TreeActions;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-4">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <InlineRename
            value={subunit.title}
            label={subunit.title}
            disabled={!rules.canEdit}
            onSave={(title) => actions.renameSubunit(subunit, title)}
          >
            <h4 className="font-semibold">
              <span className="text-text-muted tabular-nums">{number} </span>
              {subunit.title}
            </h4>
          </InlineRename>
          {subunit.syllabusSubunit ? <SyllabusTag label={subunit.syllabusSubunit} /> : null}
        </div>
        <RowMenu
          label={subunit.title}
          canEdit={rules.canEdit}
          canDelete={rules.canRestructure}
          onEdit={() => {
            actions.editSubunit(subunit);
          }}
          onDelete={() => {
            actions.askDelete({ kind: 'subunit', subunit });
          }}
        />
      </div>
      {subunit.lessons.length ? (
        <SortableList
          items={subunit.lessons}
          label={t('lessonsOf', { name: subunit.title })}
          itemLabel={(lesson) => lesson.title}
          disabled={!rules.canRestructure}
          className="gap-2"
          onReorder={(ids) => {
            actions.reorderLessons(subunit, ids);
          }}
          renderItem={(lesson, index) => (
            <LessonRow
              courseId={courseId}
              lesson={lesson}
              number={`${number}.${String(index + 1)}`}
              onRename={(title) => actions.renameLesson(lesson, title)}
              onDelete={() => {
                actions.askDelete({ kind: 'lesson', lesson });
              }}
            />
          )}
        />
      ) : (
        <p className="text-sm text-text-muted">{t('noLessons')}</p>
      )}
      {rules.canRestructure ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="self-start"
          onClick={() => {
            actions.addLesson(subunit);
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t('addLesson')}
        </Button>
      ) : null}
    </div>
  );
}

function UnitCard({
  courseId,
  unit,
  number,
  actions,
}: {
  courseId: string;
  unit: TutorUnitDto;
  number: number;
  actions: TreeActions;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  return (
    <article className="flex flex-col gap-4 rounded-card border border-border bg-surface p-4 md:p-5">
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <InlineRename
            value={unit.title}
            label={unit.title}
            disabled={!rules.canEdit}
            onSave={(title) => actions.renameUnit(unit, title)}
          >
            <h3 className="text-lg font-semibold">
              <span className="sr-only">{t('unitNumber', { number })}: </span>
              <span aria-hidden="true" className="text-text-muted tabular-nums">
                {number}{' '}
              </span>
              {unit.title}
            </h3>
          </InlineRename>
          {unit.syllabusUnit ? <SyllabusTag label={unit.syllabusUnit} /> : null}
        </div>
        <RowMenu
          label={unit.title}
          canEdit={rules.canEdit}
          canDelete={rules.canRestructure}
          onEdit={() => {
            actions.editUnit(unit);
          }}
          onDelete={() => {
            actions.askDelete({ kind: 'unit', unit });
          }}
        />
      </div>
      {unit.subunits.length ? (
        <SortableList
          items={unit.subunits}
          label={t('subunitsOf', { name: unit.title })}
          itemLabel={(subunit) => subunit.title}
          disabled={!rules.canRestructure}
          onReorder={(ids) => {
            actions.reorderSubunits(unit, ids);
          }}
          renderItem={(subunit, index) => (
            <SubunitBlock
              courseId={courseId}
              subunit={subunit}
              number={`${String(number)}.${String(index + 1)}`}
              actions={actions}
            />
          )}
        />
      ) : (
        <p className="text-text-muted">{t('noSubunits')}</p>
      )}
      {rules.canRestructure ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => {
            actions.addSubunit(unit);
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t('addSubunit')}
        </Button>
      ) : null}
    </article>
  );
}

interface TreeActions {
  renameUnit: (unit: TutorUnitDto, title: string) => Promise<boolean>;
  renameSubunit: (subunit: TutorSubunitDto, title: string) => Promise<boolean>;
  renameLesson: (lesson: TutorLessonSummaryDto, title: string) => Promise<boolean>;
  editUnit: (unit: TutorUnitDto) => void;
  editSubunit: (subunit: TutorSubunitDto) => void;
  addSubunit: (unit: TutorUnitDto) => void;
  addLesson: (subunit: TutorSubunitDto) => void;
  reorderSubunits: (unit: TutorUnitDto, ids: string[]) => void;
  reorderLessons: (subunit: TutorSubunitDto, ids: string[]) => void;
  askDelete: (target: DeleteState) => void;
}

/** Puts `ids` in the given order; ids not in the list are dropped. */
function inOrder<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.map((id) => byId.get(id)).filter((item): item is T => item !== undefined);
}

function lessonTotal(curriculum: CurriculumDto): number {
  return curriculum.units.reduce(
    (sum, unit) =>
      sum + unit.subunits.reduce((inner, subunit) => inner + subunit.lessons.length, 0),
    0,
  );
}

function Tree({
  curriculum,
  syllabus,
}: {
  curriculum: CurriculumDto;
  syllabus: SyllabusUnitDto[];
}) {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const rules = useEditRules();
  const curriculumApi = useCurriculumApi();
  const lessonsApi = useLessonsApi();
  const router = useRouter();
  const queryClient = useQueryClient();
  const run = useRunAction();
  const store = useStoreCurriculum(course.id);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const {
    target: deleting,
    open: deleteOpen,
    show: askDelete,
    close: closeDelete,
    onOpenChange: onDeleteOpenChange,
  } = useDialogTarget<DeleteState>();
  const [busy, setBusy] = useState(false);
  const courseId = course.id;
  const key = queryKeys.curriculum(courseId);

  /** Saves and keeps the returned tree; true on success. */
  const change = async (action: () => Promise<CurriculumDto>, success?: string) => {
    const next = await run(action, success);
    if (next) store(next);
    return next !== null;
  };

  /** Optimistic reorder (§8.2): move at once, put it back if the API refuses. */
  const reorder = (
    apply: (tree: CurriculumDto) => CurriculumDto,
    save: () => Promise<CurriculumDto>,
  ) => {
    const previous = queryClient.getQueryData<CurriculumDto>(key);
    if (previous) queryClient.setQueryData(key, apply(previous));
    void run(save).then((next) => {
      if (next) store(next);
      else if (previous) queryClient.setQueryData(key, previous);
    });
  };

  const actions: TreeActions = {
    renameUnit: (unit, title) => change(async () => curriculumApi.updateUnit(unit.id, { title })),
    renameSubunit: (subunit, title) =>
      change(async () => curriculumApi.updateSubunit(subunit.id, { title })),
    renameLesson: async (lesson, title) => {
      const next = await run(async () => lessonsApi.update(lesson.id, { title }));
      if (!next) return false;
      queryClient.setQueryData(queryKeys.lesson(next.id), next);
      await queryClient.invalidateQueries({ queryKey: key });
      return true;
    },
    editUnit: (unit) => {
      setDialog({ kind: 'unit', unit });
    },
    editSubunit: (subunit) => {
      const unit = curriculum.units.find((candidate) =>
        candidate.subunits.some((item) => item.id === subunit.id),
      );
      if (unit) setDialog({ kind: 'subunit', unit, subunit });
    },
    addSubunit: (unit) => {
      setDialog({ kind: 'subunit', unit, subunit: null });
    },
    addLesson: (subunit) => {
      setDialog({ kind: 'lesson', subunit });
    },
    reorderSubunits: (unit, ids) => {
      reorder(
        (tree) => ({
          ...tree,
          units: tree.units.map((item) =>
            item.id === unit.id ? { ...item, subunits: inOrder(item.subunits, ids) } : item,
          ),
        }),
        async () => curriculumApi.reorderSubunits(unit.id, ids),
      );
    },
    reorderLessons: (subunit, ids) => {
      reorder(
        (tree) => ({
          ...tree,
          units: tree.units.map((unit) => ({
            ...unit,
            subunits: unit.subunits.map((item) =>
              item.id === subunit.id ? { ...item, lessons: inOrder(item.lessons, ids) } : item,
            ),
          })),
        }),
        async () => curriculumApi.reorderLessons(subunit.id, ids),
      );
    },
    askDelete,
  };

  const submitDialog = async (values: SectionValues): Promise<boolean> => {
    if (!dialog) return false;
    switch (dialog.kind) {
      case 'unit':
        return dialog.unit
          ? change(
              async () =>
                curriculumApi.updateUnit(dialog.unit?.id ?? '', {
                  title: values.title,
                  syllabusUnitId: values.tagId,
                }),
              t('saved'),
            )
          : change(
              async () =>
                curriculumApi.createUnit(courseId, {
                  title: values.title,
                  syllabusUnitId: values.tagId,
                }),
              t('unitAdded'),
            );
      case 'subunit':
        return dialog.subunit
          ? change(
              async () =>
                curriculumApi.updateSubunit(dialog.subunit?.id ?? '', {
                  title: values.title,
                  syllabusSubunitId: values.tagId,
                }),
              t('saved'),
            )
          : change(
              async () =>
                curriculumApi.createSubunit(dialog.unit.id, {
                  title: values.title,
                  syllabusSubunitId: values.tagId,
                }),
              t('subunitAdded'),
            );
      case 'lesson': {
        const lesson = await run(
          async () => curriculumApi.createLesson(dialog.subunit.id, { title: values.title }),
          t('lessonAdded'),
        );
        if (!lesson) return false;
        queryClient.setQueryData(queryKeys.lesson(lesson.id), lesson);
        void queryClient.invalidateQueries({ queryKey: key });
        void queryClient.invalidateQueries({ queryKey: queryKeys.course(courseId) });
        router.push(routes.lesson(courseId, lesson.id));
        return true;
      }
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    const done = await change(async () => {
      switch (deleting.kind) {
        case 'unit':
          return curriculumApi.removeUnit(deleting.unit.id);
        case 'subunit':
          return curriculumApi.removeSubunit(deleting.subunit.id);
        case 'lesson':
          return curriculumApi.removeLesson(deleting.lesson.id);
      }
    }, t('deleted'));
    setBusy(false);
    if (done) closeDelete();
  };

  const deleteText = (() => {
    if (!deleting) return '';
    switch (deleting.kind) {
      case 'unit': {
        const lessons = deleting.unit.subunits.reduce((sum, item) => sum + item.lessons.length, 0);
        return t('deleteUnitText', { subunits: deleting.unit.subunits.length, lessons });
      }
      case 'subunit':
        return t('deleteSubunitText', { lessons: deleting.subunit.lessons.length });
      case 'lesson':
        return t('deleteLessonText');
    }
  })();
  const deleteName = !deleting
    ? ''
    : deleting.kind === 'unit'
      ? deleting.unit.title
      : deleting.kind === 'subunit'
        ? deleting.subunit.title
        : deleting.lesson.title;

  const lessons = lessonTotal(curriculum);
  const seconds = curriculum.units
    .flatMap((unit) => unit.subunits.flatMap((subunit) => subunit.lessons))
    .reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold">{t('title')}</h2>
          <p className="text-text-muted">
            {curriculum.units.length
              ? t('summary', {
                  units: curriculum.units.length,
                  lessons,
                  duration: formatClock(seconds),
                })
              : t('subtitle')}
          </p>
        </div>
        {rules.canRestructure && curriculum.units.length ? (
          <Button
            type="button"
            onClick={() => {
              setDialog({ kind: 'unit', unit: null });
            }}
          >
            <Plus aria-hidden="true" className="size-5" />
            {t('addUnit')}
          </Button>
        ) : null}
      </div>
      <EditNotice />

      {curriculum.units.length === 0 ? (
        <EmptyState
          title={t('emptyTitle')}
          description={t('emptyText')}
          action={
            rules.canRestructure ? (
              <Button
                type="button"
                onClick={() => {
                  setDialog({ kind: 'unit', unit: null });
                }}
              >
                <Plus aria-hidden="true" className="size-5" />
                {t('addFirstUnit')}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <SortableList
          items={curriculum.units}
          label={t('unitsLabel')}
          itemLabel={(unit) => unit.title}
          disabled={!rules.canRestructure}
          className="gap-4"
          onReorder={(ids) => {
            reorder(
              (tree) => ({ ...tree, units: inOrder(tree.units, ids) }),
              async () => curriculumApi.reorderUnits(courseId, ids),
            );
          }}
          renderItem={(unit, index) => (
            <UnitCard courseId={courseId} unit={unit} number={index + 1} actions={actions} />
          )}
        />
      )}

      <SectionDialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
        kind={dialog?.kind ?? 'unit'}
        initial={
          dialog?.kind === 'unit' && dialog.unit
            ? { title: dialog.unit.title, tag: dialog.unit.syllabusUnit }
            : dialog?.kind === 'subunit' && dialog.subunit
              ? { title: dialog.subunit.title, tag: dialog.subunit.syllabusSubunit }
              : null
        }
        syllabus={syllabus}
        withinUnitId={dialog?.kind === 'subunit' ? (dialog.unit.syllabusUnit?.id ?? null) : null}
        onSubmit={submitDialog}
      />
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={onDeleteOpenChange}
        title={t('deleteTitle', { name: deleteName })}
        description={deleteText}
        confirmLabel={t('delete')}
        cancelLabel={tc('cancel')}
        tone="danger"
        loading={busy}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}

/** T-STR-01..07: units → subunits → lessons with add, rename, reorder and delete. */
export function CurriculumBuilder() {
  const t = useTranslations('curriculum');
  const tc = useTranslations('common');
  const course = useEditedCourse();
  const curriculum = useCurriculum(course.id);
  const syllabus = useSyllabus(course.subject.id);

  if (curriculum.isPending) {
    return (
      <div role="status" aria-label={tc('loading')} className="flex flex-col gap-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-48 rounded-card" />
        <Skeleton className="h-48 rounded-card" />
      </div>
    );
  }
  if (curriculum.isError) {
    return (
      <ErrorState
        title={t('loadError')}
        action={<Button onClick={() => void curriculum.refetch()}>{tc('retry')}</Button>}
      />
    );
  }
  return <Tree curriculum={curriculum.data} syllabus={syllabus.data ?? []} />;
}
