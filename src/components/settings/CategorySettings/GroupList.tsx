// src/components/settings/categories/group-list.tsx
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
import { SortableGroupRow } from "./SortableGroup"
import type { GroupType } from "@/src/types/categories"

export function GroupList({
  groups,
  expanded,
  onToggleExpand,
  onReorderGroups,
  ...rowHandlers
}: {
  groups: GroupType[]
  expanded: Set<string>
  onToggleExpand: (id: string) => void
  onReorderGroups: (ids: string[]) => void
  onUpdateGroup: (id: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteGroup: (id: string) => void
  onAddChild: (groupId: string, input: { name: string; icon: string; color: string; type: string }) => void
  onUpdateChild: (groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteChild: (groupId: string, childId: string) => void
  onReorderChildren: (groupId: string, ids: string[]) => void
}) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }))

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = groups.findIndex((g) => g.id === active.id)
    const newIndex = groups.findIndex((g) => g.id === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    onReorderGroups(arrayMove(groups, oldIndex, newIndex).map((g) => g.id))
  }

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={groups.map((g) => g.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-1">
          {groups.map((group) => (
            <SortableGroupRow
              key={group.id}
              group={group}
              isExpanded={expanded.has(group.id)}
              onToggleExpand={() => onToggleExpand(group.id)}
              {...rowHandlers}
            />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  )
}