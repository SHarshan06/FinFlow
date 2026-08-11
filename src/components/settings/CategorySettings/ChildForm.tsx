// src/components/settings/categories/add-child-form.tsx
"use client"

import { useState } from "react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Plus, Check, X } from "lucide-react"
import { IconPickerButton, ColorPickerButton } from "./IconPicker"

export function AddChildForm({
  groupId,
  onAdd,
  defaultType,
}: {
  groupId: string
  onAdd: (groupId: string, input: { name: string; icon: string; color: string; type: string }) => void
  defaultType: string
}) {
  const [isAdding, setIsAdding] = useState(false)
  const [name, setName] = useState("")
  const [icon, setIcon] = useState("Tag")
  const [color, setColor] = useState("#64748b")

  function reset() {
    setName(""); setIcon("Tag"); setColor("#64748b"); setIsAdding(false)
  }

  function submit() {
    if (!name.trim()) return
    onAdd(groupId, { name: name.trim(), icon, color, type: defaultType })
    reset()
  }

  if (!isAdding) {
    return (
      <Button variant="ghost" size="lg" className="h-7 text-xs text-muted-foreground justify-start gap-1.5 mt-1" onClick={() => setIsAdding(true)}>
        <Plus className="size-3" /> Add subcategory
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2 mt-1">
      <IconPickerButton value={icon} onChange={setIcon} />
      <ColorPickerButton value={color} onChange={setColor} />
      <Input
        autoFocus
        placeholder="Subcategory name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        className="h-7 text-[13px] flex-1"
      />
      <div className="flex items-center gap-0.5">
        <Button size="icon-xs" variant="ghost" onClick={submit}><Check /></Button>
        <Button size="icon-xs" variant="ghost" onClick={reset}><X /></Button>
      </div>
    </div>
  )
}