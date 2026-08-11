// src/components/settings/categories/sortable-group-row.tsx
"use client"

import { useState } from "react"
import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/src/components/ui/alert-dialog"
import { GripVertical, Pencil, Trash2, ChevronDown, ChevronRight, Check, X } from "lucide-react"
import { CategoryIcon, IconPickerButton, ColorPickerButton } from "./IconPicker"
import { ChildList } from "./ChildList"
import { AddChildForm } from "./ChildForm"
import type { GroupType } from "@/src/types/categories"

export function SortableGroupRow({
  group,
  isExpanded,
  onToggleExpand,
  onUpdateGroup,
  onDeleteGroup,
  onAddChild,
  onUpdateChild,
  onDeleteChild,
  onReorderChildren,
}: {
  group: GroupType
  isExpanded: boolean
  onToggleExpand: () => void
  onUpdateGroup: (id: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteGroup: (id: string) => void
  onAddChild: (groupId: string, input: { name: string; icon: string; color: string; type: string }) => void
  onUpdateChild: (groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDeleteChild: (groupId: string, childId: string) => void
  onReorderChildren: (groupId: string, ids: string[]) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: group.id })
  const [isEditing, setIsEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [draft, setDraft] = useState({ name: group.name, icon: group.icon ?? "", color: group.color ?? "" })

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  function startEdit() {
    setDraft({ name: group.name, icon: group.icon ?? "", color: group.color ?? "" })
    setIsEditing(true)
  }

  function save() {
    onUpdateGroup(group.id, draft)
    setIsEditing(false)
  }

  return (
    <div ref={setNodeRef} style={style} className="rounded-lg border border-border bg-card">
      <div className="flex items-center gap-2 px-2 py-2">
        <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground touch-none">
          <GripVertical className="size-4" />
        </button>
        <button onClick={onToggleExpand} className="text-muted-foreground">
          {isExpanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>

        {isEditing ? (
          <>
            <IconPickerButton value={draft.icon} onChange={(icon) => setDraft((d) => ({ ...d, icon }))} />
            <ColorPickerButton value={draft.color} onChange={(color) => setDraft((d) => ({ ...d, color }))} />
            <Input
              autoFocus
              value={draft.name}
              onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              className="h-8 text-[13px] flex-1"
            />
						<div className="flex items-center gap-0.5">
							<Button size="icon-sm" variant="ghost" onClick={save}><Check className="size-3.5" /></Button>
							<Button size="icon-sm" variant="ghost" onClick={() => setIsEditing(false)}><X className="size-3.5" /></Button>
						</div>
          </>
        ) : (
          <>
            <span style={{ color: group.color ?? undefined }}>
              <CategoryIcon name={group.icon} className="size-4" />
            </span>
            <span className="text-[13px] font-medium flex-1">{group.name}</span>
            <span className="text-[11px] text-muted-foreground">{group.children.length}</span>
            <div className="flex items-center gap-0.5">
							<Button size="icon-sm" variant="ghost" onClick={startEdit}><Pencil className="size-3.5" /></Button>
							<Button size="icon-sm" variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}>
								<Trash2 className="size-3.5" />
							</Button>
            </div>
          </>
        )}
      </div>

      {isExpanded && (
        <div className="border-t border-border px-2 py-2">
          <ChildList
            groupId={group.id}
            children_={group.children}
            onUpdateChild={onUpdateChild}
            onDeleteChild={onDeleteChild}
            onReorderChildren={onReorderChildren}
          />
          <AddChildForm groupId={group.id} onAdd={onAddChild} defaultType={group.type} />
        </div>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{group.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              {group.children.length > 0
                ? `Its ${group.children.length} subcategor${group.children.length === 1 ? "y" : "ies"} won't be deleted — they'll become their own top-level groups. Transactions on this group itself will become uncategorized.`
                : "Transactions using this category will become uncategorized."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDeleteGroup(group.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}