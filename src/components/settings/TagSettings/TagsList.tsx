"use client"

import { useState } from "react"
import { Trash2, Edit2, Check, X } from "lucide-react"
import { ColorPicker } from "./ColorPicker"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Tag } from "@/generated/prisma/client"

type TagWithoutTimestamps = Omit<Tag, "createdAt" | "updatedAt">

type TagsListProps = {
  tags: TagWithoutTimestamps[]
  onUpdateTag: (id: string, data: { name?: string; color?: string }) => void
  onDeleteTag: (id: string) => Promise<void>
}

export function TagsList({
  tags,
  onUpdateTag,
  onDeleteTag,
}: TagsListProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editColor, setEditColor] = useState("")

  function startEdit(tag: TagWithoutTimestamps) {
    setEditingId(tag.id)
    setEditName(tag.name)
    setEditColor(tag.color ?? "")
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName("")
    setEditColor("")
  }

  function saveEdit(id: string) {
    const changes: { name?: string; color?: string } = {}
    if (editName.trim()) changes.name = editName.trim()
    if (editColor) changes.color = editColor
    if (Object.keys(changes).length > 0) {
      onUpdateTag(id, changes)
    }
    cancelEdit()
  }

  return (
    <div>
      {/* Tags list */}
      {tags.length === 0 ? (
        <p className="text-[12px] text-muted-foreground px-1 py-2">
          No tags yet. Create one using the button above.
        </p>
      ) : (
        <div className="space-y-2">
          {tags.map((tag) => (
            <div
              key={tag.id}
              className="flex items-center gap-2 px-4 py-1.5 rounded-lg border border-border bg-card hover:bg-card/80 transition-colors group"
            >
              {editingId === tag.id ? (
                // Edit mode
                <>
                  <ColorPicker
                    value={editColor}
                    onChange={setEditColor}
                    side="bottom"
                  />
                  <Input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="flex-1 h-8 text-sm"
                    autoFocus
                  />
                  <div className="flex items-center gap-0.5">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => saveEdit(tag.id)}
                      title="Save"
                    >
                      <Check className="size-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={cancelEdit}
                      title="Cancel"
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </>
              ) : (
                // View mode
                <>
                  {tag.color ? (
                    <div
                      className="h-4 w-4 rounded-full border border-border flex-shrink-0"
                      style={{ backgroundColor: tag.color }}
                    />
                  ) : (
                    <div className="h-4 w-4 rounded-full border border-border flex-shrink-0 bg-muted" />
                  )}
                  <span className="flex-1 text-sm font-medium text-foreground">
                    {tag.name}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      onClick={() => startEdit(tag)}
                      title="Edit"
                    >
                      <Edit2 className="size-3.5" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => onDeleteTag(tag.id)}
                      title="Delete"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}