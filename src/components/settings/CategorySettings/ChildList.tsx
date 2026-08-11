// src/components/settings/categories/child-list.tsx
"use client"

import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { SortableContext, arrayMove, verticalListSortingStrategy } from "@dnd-kit/sortable"
import { SortableChildRow } from "./SortableChild"
import type { ChildType } from "@/src/types/categories"

export function ChildList({
  groupId,
  children_,
  onUpdateChild,
  onDeleteChild,
  onReorderChildren,
}: {
  groupId: string
  children_: ChildType[]
  onUpdateChild: (groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteChild: (groupId: string, childId: string) => void
  onReorderChildren: (groupId: string, ids: string[]) => void
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = children_.findIndex((c) => c.id === active.id)
    const newIndex = children_.findIndex((c) => c.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    onReorderChildren(groupId, arrayMove(children_, oldIndex, newIndex).map((c) => c.id))
  }

  if (children_.length === 0) {
    return <p className="text-[12px] text-muted-foreground py-1 px-2">No subcategories yet.</p>
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={children_.map((c) => c.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-0.5">
          {children_.map((child) => (
            <SortableChildRow
              key={child.id}
              groupId={groupId}
              child={child}
              onUpdate={onUpdateChild}
              onDelete={onDeleteChild}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}