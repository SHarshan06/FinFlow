// src/components/settings/categories/category-section.tsx
"use client"

import { AddGroupForm } from "./GroupForm"
import { GroupList } from "./GroupList"
import type { GroupType } from "@/src/types/categories"

type RowHandlers = {
  onUpdateGroup: (id: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteGroup: (id: string) => void
  onAddChild: (groupId: string, input: { name: string; icon: string; color: string; type: string }) => void
  onUpdateChild: (groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteChild: (groupId: string, childId: string) => void
  onReorderChildren: (groupId: string, ids: string[]) => void
}

export function CategorySection({
  title,
  groups,
  expanded,
  onToggleExpand,
  onReorderGroups,
  onAddGroup,
  ...rowHandlers
}: RowHandlers & {
  title: string
  groups: GroupType[]
  expanded: Set<string>
  onToggleExpand: (id: string) => void
  onReorderGroups: (ids: string[]) => void
  onAddGroup: (input: { name: string; icon: string; color: string }) => void
}) {
  return (
    <div className="flex flex-col gap-2">
			<div className="flex flex-row items-center justify-between">
				<span className="text-sm font-semibold text-muted-foreground">
					{title}
				</span>
				<AddGroupForm onAdd={onAddGroup} />
			</div>

      {groups.length === 0 ? (
        <p className="text-[12px] text-muted-foreground px-1 py-1">
          No {title.toLowerCase()} categories yet.
        </p>
      ) : (
        <GroupList
          groups={groups}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
          onReorderGroups={onReorderGroups}
          {...rowHandlers}
        />
      )}      
    </div>
  )
}