'use client';

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button } from '@/ui/components/button';
import { cn } from '@/ui/lib/utils';
import { ArrowDown, ArrowUp, GripVertical } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';

function SortableRow({
  id,
  index,
  count,
  label,
  disabled,
  onMove,
  children,
}: {
  id: string;
  index: number;
  count: number;
  label: string;
  disabled: boolean;
  onMove: (from: number, to: number) => void;
  /** Gets the handle to place inside; otherwise the handle stands at the left. */
  children: ReactNode | ((handle: ReactNode) => ReactNode);
}) {
  const t = useTranslations('sortable');
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });
  const handle = disabled ? null : (
    <div className="flex shrink-0 flex-col items-center justify-center">
      {/* Desktop: drag handle (also works with Space + arrow keys). */}
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={t('dragHandle', { name: label })}
        className="hidden h-11 w-8 cursor-grab touch-none items-center justify-center rounded-control text-text-muted hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none active:cursor-grabbing md:inline-flex"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-4" />
      </button>
      {/* Phones: drag-and-drop falls back to buttons (§7.3). */}
      <div className="flex flex-col md:hidden">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('moveUp', { name: label })}
          disabled={index === 0}
          onClick={() => {
            onMove(index, index - 1);
          }}
        >
          <ArrowUp aria-hidden="true" className="size-5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('moveDown', { name: label })}
          disabled={index === count - 1}
          onClick={() => {
            onMove(index, index + 1);
          }}
        >
          <ArrowDown aria-hidden="true" className="size-5" />
        </Button>
      </div>
    </div>
  );
  const inside = typeof children === 'function';
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'relative',
        !inside && 'flex items-stretch gap-2',
        isDragging && 'z-10 opacity-80',
      )}
    >
      {inside ? (
        children(handle)
      ) : (
        <>
          {handle}
          <div className="min-w-0 flex-1">{children}</div>
        </>
      )}
    </li>
  );
}

/**
 * A vertical list the tutor can reorder: drag handle on desktop (mouse,
 * touch or keyboard), Move up / Move down buttons on phones. `onReorder`
 * receives the ids in the new order.
 */
export function SortableList<T extends { id: string }>({
  items,
  label,
  renderItem,
  itemLabel,
  onReorder,
  disabled = false,
  handleInside = false,
  className,
}: {
  items: T[];
  /** Accessible name of the list. */
  label: string;
  itemLabel: (item: T) => string;
  renderItem: (item: T, index: number, handle: ReactNode) => ReactNode;
  onReorder: (orderedIds: string[]) => void;
  disabled?: boolean;
  /** `renderItem` places the drag handle itself (its third argument). */
  handleInside?: boolean;
  className?: string;
}) {
  const t = useTranslations('sortable');
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = items.map((item) => item.id);
  const move = (from: number, to: number) => {
    if (from === to || to < 0 || to >= items.length) return;
    onReorder(arrayMove(ids, from, to));
  };
  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    move(ids.indexOf(String(active.id)), ids.indexOf(String(over.id)));
  };
  const nameOf = (id: string | number) => {
    const item = items.find((candidate) => candidate.id === String(id));
    return item ? itemLabel(item) : '';
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={onDragEnd}
      accessibility={{
        screenReaderInstructions: { draggable: t('instructions') },
        announcements: {
          onDragStart: ({ active }) => t('picked', { name: nameOf(active.id) }),
          onDragOver: ({ active, over }) =>
            over
              ? t('over', { name: nameOf(active.id), position: ids.indexOf(String(over.id)) + 1 })
              : undefined,
          onDragEnd: ({ active, over }) =>
            over
              ? t('dropped', {
                  name: nameOf(active.id),
                  position: ids.indexOf(String(over.id)) + 1,
                })
              : undefined,
          onDragCancel: ({ active }) => t('cancelled', { name: nameOf(active.id) }),
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul aria-label={label} className={cn('flex flex-col gap-3', className)}>
          {items.map((item, index) => (
            <SortableRow
              key={item.id}
              id={item.id}
              index={index}
              count={items.length}
              label={itemLabel(item)}
              disabled={disabled || items.length < 2}
              onMove={move}
            >
              {handleInside
                ? (handle: ReactNode) => renderItem(item, index, handle)
                : renderItem(item, index, null)}
            </SortableRow>
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
