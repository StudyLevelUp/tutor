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
import { cn } from '@/ui/lib/utils';
import { useQueryClient } from '@tanstack/react-query';
import { ChevronDown, MoreVertical, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { SortableList } from '@/components/common/sortable-list';
import { useEditRules, useEditedCourse } from '@/components/courses/editor/course-frame';
import { formatClock } from '@/lib/clock';
import { routes } from '@/lib/routes';
import { EditNotice } from './edit-notice';
import { InlineRename } from './inline-rename';
import { LessonVideoState, LessonVisibility } from './lesson-badges';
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

/** Rename pencils appear on hover or focus; always there on touch screens. */
const RENAME =
  'group/name [&>button]:transition-opacity [@media(hover:hover)]:[&>button]:opacity-0 [@media(hover:hover)]:[&>button]:group-hover/name:opacity-100 [&>button]:focus-visible:opacity-100';

const ADD_ROW =
  'flex min-h-12 w-full items-center gap-2 px-4 text-left text-sm font-medium transition-colors hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset md:pl-14';

function LessonRow({
  courseId,
  lesson,
  number,
  needsVideo,
  handle,
  onRename,
  onDelete,
}: {
  courseId: string;
  lesson: TutorLessonSummaryDto;
  /** Its place in the whole course. */
  number: number;
  /** The next lesson to give a video: marked in yellow. */
  needsVideo: boolean;
  handle: ReactNode;
  onRename: (title: string) => Promise<boolean>;
  onDelete: () => void;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  const facts = [
    lesson.durationSeconds ? formatClock(lesson.durationSeconds) : null,
    lesson.pastPaperQuestionCount > 0
      ? t('ppqCount', { count: lesson.pastPaperQuestionCount })
      : null,
    lesson.attachmentCount > 0 ? t('fileCount', { count: lesson.attachmentCount }) : null,
    lesson.isFreePreview ? t('freePreview') : null,
  ].filter(Boolean);
  return (
    <div
      className={cn(
        'flex items-center gap-2 border-b border-border py-1.5 pr-2 pl-2 md:pl-3',
        needsVideo ? 'bg-highlight' : 'bg-surface',
      )}
    >
      {handle}
      <span className="w-7 shrink-0 text-center font-mono text-[0.8125rem] tabular-nums">
        {number}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1 md:flex-row md:items-center md:gap-4">
        <div className="flex min-w-0 flex-1 flex-col">
          <InlineRename
            value={lesson.title}
            label={lesson.title}
            disabled={!rules.canEdit}
            onSave={onRename}
            className={RENAME}
          >
            <Link
              href={routes.lesson(courseId, lesson.id)}
              className="block py-1 text-ui font-medium [overflow-wrap:break-word] underline-offset-4 hover:underline"
            >
              {lesson.title}
            </Link>
          </InlineRename>
          {facts.length ? (
            <p
              className={cn(
                'text-[0.8125rem] tabular-nums md:-mt-1.5 md:pb-1.5',
                needsVideo ? 'text-text' : 'text-text-muted',
              )}
            >
              {facts.join(', ')}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-4 pb-1 text-sm md:pb-0">
          <span className="md:w-24">
            <LessonVideoState status={lesson.videoStatus} />
          </span>
          <span className="md:w-20">
            <LessonVisibility visibility={lesson.visibility} />
          </span>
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
  handle,
  actions,
}: {
  courseId: string;
  subunit: TutorSubunitDto;
  number: string;
  handle: ReactNode;
  actions: TreeActions;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border bg-background py-1.5 pr-2 pl-2 md:pl-3">
        {handle}
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 pl-1">
          <InlineRename
            value={subunit.title}
            label={subunit.title}
            disabled={!rules.canEdit}
            onSave={(title) => actions.renameSubunit(subunit, title)}
            className={RENAME}
          >
            <h4 className="py-1.5 text-ui font-semibold">
              <span className="tabular-nums">{number} </span>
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
          handleInside
          className="gap-0"
          onReorder={(ids) => {
            actions.reorderLessons(subunit, ids);
          }}
          renderItem={(lesson, _index, lessonHandle) => (
            <LessonRow
              courseId={courseId}
              lesson={lesson}
              number={actions.lessonNumber(lesson.id)}
              needsVideo={actions.nextWithoutVideo === lesson.id}
              handle={lessonHandle}
              onRename={(title) => actions.renameLesson(lesson, title)}
              onDelete={() => {
                actions.askDelete({ kind: 'lesson', lesson });
              }}
            />
          )}
        />
      ) : (
        <p className="border-b border-border px-4 py-3 text-sm text-text-muted md:pl-14">
          {t('noLessons')}
        </p>
      )}
      {rules.canRestructure ? (
        <button
          type="button"
          className={cn(ADD_ROW, 'border-b border-border')}
          onClick={() => {
            actions.addLesson(subunit);
          }}
        >
          <Plus aria-hidden="true" className="size-4" />
          {t('addLesson')}
        </button>
      ) : null}
    </div>
  );
}

function UnitCard({
  courseId,
  unit,
  number,
  open,
  onToggle,
  handle,
  actions,
}: {
  courseId: string;
  unit: TutorUnitDto;
  number: number;
  open: boolean;
  onToggle: () => void;
  handle: ReactNode;
  actions: TreeActions;
}) {
  const t = useTranslations('curriculum');
  const rules = useEditRules();
  const lessons = unit.subunits.flatMap((subunit) => subunit.lessons);
  const seconds = lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);
  const bodyId = `unit-${unit.id}`;
  return (
    <article className="overflow-hidden rounded-card border border-border bg-surface">
      <div className="flex items-center gap-2 py-2.5 pr-2 pl-2 md:pl-3">
        {handle}
        <div className="flex min-w-0 flex-1 flex-col pl-1">
          <InlineRename
            value={unit.title}
            label={unit.title}
            disabled={!rules.canEdit}
            onSave={(title) => actions.renameUnit(unit, title)}
            className={RENAME}
          >
            <h3 className="py-1 text-[1.0625rem] font-semibold">
              {t('unitNumber', { number })}. {unit.title}
            </h3>
          </InlineRename>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted tabular-nums md:-mt-1">
            {t('unitMeta', {
              subunits: unit.subunits.length,
              lessons: lessons.length,
              duration: formatClock(seconds),
            })}
            {unit.syllabusUnit ? <SyllabusTag label={unit.syllabusUnit} /> : null}
          </div>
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
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-expanded={open}
          aria-controls={bodyId}
          aria-label={t(open ? 'closeUnit' : 'openUnit', { name: unit.title })}
          onClick={onToggle}
        >
          <ChevronDown
            aria-hidden="true"
            className={cn('size-5 transition-transform', open && 'rotate-180')}
          />
        </Button>
      </div>
      <div id={bodyId} hidden={!open} className="-mb-px border-t border-border">
        {unit.subunits.length ? (
          <SortableList
            items={unit.subunits}
            label={t('subunitsOf', { name: unit.title })}
            itemLabel={(subunit) => subunit.title}
            disabled={!rules.canRestructure}
            handleInside
            className="gap-0"
            onReorder={(ids) => {
              actions.reorderSubunits(unit, ids);
            }}
            renderItem={(subunit, index, subunitHandle) => (
              <SubunitBlock
                courseId={courseId}
                subunit={subunit}
                number={`${String(number)}.${String(index + 1)}`}
                handle={subunitHandle}
                actions={actions}
              />
            )}
          />
        ) : (
          <p className="px-4 py-4 text-sm text-text-muted">{t('noSubunits')}</p>
        )}
        {rules.canRestructure ? (
          <div className="bg-background p-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                actions.addSubunit(unit);
              }}
            >
              <Plus aria-hidden="true" className="size-4" />
              {t('addSubunit')}
            </Button>
          </div>
        ) : null}
      </div>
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
  /** Place of a lesson in the whole course, from 1. */
  lessonNumber: (lessonId: string) => number;
  /** The first lesson that still has no video. */
  nextWithoutVideo: string | null;
}

/** Puts `ids` in the given order; ids not in the list are dropped. */
function inOrder<T extends { id: string }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.map((id) => byId.get(id)).filter((item): item is T => item !== undefined);
}

function allLessons(curriculum: CurriculumDto): TutorLessonSummaryDto[] {
  return curriculum.units.flatMap((unit) => unit.subunits.flatMap((subunit) => subunit.lessons));
}

/** Short courses open in full; longer ones only where work is left. */
function unitsToOpen(curriculum: CurriculumDto): string[] {
  const { units } = curriculum;
  if (units.length <= 2) return units.map((unit) => unit.id);
  const unfinished = units.find((unit) =>
    unit.subunits.some((subunit) => subunit.lessons.some((lesson) => !lesson.videoStatus)),
  );
  const first = unfinished ?? units[0];
  return first ? [first.id] : [];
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
  const [openUnits, setOpenUnits] = useState(() => unitsToOpen(curriculum));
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

  const lessons = allLessons(curriculum);
  const withoutVideo = lessons.filter((lesson) => !lesson.videoStatus);
  const toggle = (unitId: string) => {
    setOpenUnits((current) =>
      current.includes(unitId) ? current.filter((id) => id !== unitId) : [...current, unitId],
    );
  };

  const actions: TreeActions = {
    lessonNumber: (lessonId) => lessons.findIndex((lesson) => lesson.id === lessonId) + 1,
    nextWithoutVideo: rules.canRestructure ? (withoutVideo[0]?.id ?? null) : null,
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
          : change(async () => {
              const next = await curriculumApi.createUnit(courseId, {
                title: values.title,
                syllabusUnitId: values.tagId,
              });
              // Open the new unit, ready for its first subunit.
              const known = new Set(curriculum.units.map((unit) => unit.id));
              const added = next.units.filter((unit) => !known.has(unit.id)).map((unit) => unit.id);
              setOpenUnits((current) => [...current, ...added]);
              return next;
            }, t('unitAdded'));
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

  const seconds = lessons.reduce((sum, lesson) => sum + (lesson.durationSeconds ?? 0), 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[1.0625rem] font-semibold">
            {curriculum.units.length
              ? t('summary', {
                  units: curriculum.units.length,
                  lessons: lessons.length,
                  duration: formatClock(seconds),
                })
              : t('title')}
          </h2>
          <p className="text-ui text-text-muted empty:hidden">
            {!curriculum.units.length
              ? t('subtitle')
              : withoutVideo.length
                ? t('withoutVideo', { count: withoutVideo.length })
                : rules.canRestructure
                  ? t('allHaveVideo')
                  : null}
          </p>
        </div>
        {rules.canRestructure && curriculum.units.length ? (
          <Button
            type="button"
            variant="outline"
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
          handleInside
          onReorder={(ids) => {
            reorder(
              (tree) => ({ ...tree, units: inOrder(tree.units, ids) }),
              async () => curriculumApi.reorderUnits(courseId, ids),
            );
          }}
          renderItem={(unit, index, handle) => (
            <UnitCard
              courseId={courseId}
              unit={unit}
              number={index + 1}
              open={openUnits.includes(unit.id)}
              onToggle={() => {
                toggle(unit.id);
              }}
              handle={handle}
              actions={actions}
            />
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
