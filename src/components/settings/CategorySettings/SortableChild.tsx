// src/components/settings/categories/sortable-child-row.tsx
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
import { GripVertical, Pencil, Trash2, Check, X } from "lucide-react"
import { CategoryIcon, IconPickerButton, ColorPickerButton } from "./IconPicker"
import type { ChildType } from "@/src/types/categories"

export function SortableChildRow({
  groupId,
  child,
  onUpdate,
  onDelete,
}: {
  groupId: string
  child: ChildType
  onUpdate: (groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) => void
  onDelete: (groupId: string, childId: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: child.id })
  const [isEditing, setIsEditing] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [draft, setDraft] = useState({ name: child.name, icon: child.icon ?? "", color: child.color ?? "" })

  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }

  function startEdit() {
    setDraft({ name: child.name, icon: child.icon ?? "", color: child.color ?? "" })
    setIsEditing(true)
  }

  function save() {
    onUpdate(groupId, child.id, draft)
    setIsEditing(false)
  }

  return (
    <div ref={setNodeRef} style={style} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted/50">
      <button {...attributes} {...listeners} className="cursor-grab text-muted-foreground touch-none">
        <GripVertical className="size-3.5" />
      </button>

      {isEditing ? (
        <>
          <IconPickerButton value={draft.icon} onChange={(icon) => setDraft((d) => ({ ...d, icon }))} />
          <ColorPickerButton value={draft.color} onChange={(color) => setDraft((d) => ({ ...d, color }))} />
          <Input
            autoFocus
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className="h-7 text-[13px] flex-1"
          />
					<div className="flex items-center gap-0.5">
						<Button size="icon-sm" variant="ghost" onClick={save}><Check className="size-3"/></Button>
						<Button size="icon-sm" variant="ghost" onClick={() => setIsEditing(false)}><X className="size-3"/></Button>
					</div>
        </>
      ) : (
        <>
          <span style={{ color: child.color ?? undefined }}>
            <CategoryIcon name={child.icon} className="size-3.5" />
          </span>
          <span className="text-[13px] flex-1">{child.name}</span>
          <div className="flex items-center gap-0.5">
						<Button size="icon-sm" variant="ghost" onClick={startEdit}><Pencil className="size-3"/></Button>
						<Button size="icon-sm" variant="ghost" className="text-destructive" onClick={() => setConfirmDelete(true)}>
							<Trash2 className="size-3"/>
						</Button>
          </div>
        </>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{child.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              Transactions using this category will become uncategorized.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => onDelete(groupId, child.id)}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}