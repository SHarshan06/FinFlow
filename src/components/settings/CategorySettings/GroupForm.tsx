// src/components/settings/categories/add-group-form.tsx
"use client"

import { useState } from "react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Plus, Check, X } from "lucide-react"
import { IconPickerButton, ColorPickerButton } from "./IconPicker"

// Note: groups no longer carry a type selector — a group's type is fixed by
// whichever section (Income/Expense) its "Add group" form lives in.
export function AddGroupForm({ onAdd }: { onAdd: (input: { name: string; icon: string; color: string }) => void }) {
  const [isAdding, setIsAdding] = useState(false)
  const [name, setName] = useState("")
  const [icon, setIcon] = useState("Tag")
  const [color, setColor] = useState("#64748b")

  function reset() {
    setName(""); setIcon("Tag"); setColor("#64748b"); setIsAdding(false)
  }

  function submit() {
    if (!name.trim()) return
    onAdd({ name: name.trim(), icon, color })
    reset()
  }

  if (!isAdding) {
    return (
      <Button variant="default" size="lg" className="h-8 text-sm justify-start gap-2 w-fit" onClick={() => setIsAdding(true)}>
        <Plus className="size-3.5" /> Add group
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-2">
      <IconPickerButton value={icon} onChange={setIcon} />
      <ColorPickerButton value={color} onChange={setColor} />
      <Input
        autoFocus
        placeholder="Group name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && submit()}
        className="h-8 text-sm flex-1"
      />
      <div className="flex items-center gap-0.5">
        <Button size="icon-sm" variant="ghost" onClick={submit}><Check /></Button>
        <Button size="icon-sm" variant="ghost" onClick={reset}><X /></Button>
      </div>
    </div>
  )
}