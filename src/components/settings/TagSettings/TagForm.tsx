"use client"

import { useState } from "react"
import { Plus, Check, X } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { ColorPicker } from "./ColorPicker"

type TagFormProps = {
  onAdd: (input: { name: string; color?: string }) => Promise<void>
}

export function TagForm({ onAdd }: TagFormProps) {
  const [isAdding, setIsAdding] = useState(false)
  const [name, setName] = useState("")
  const [color, setColor] = useState("")
  const [loading, setLoading] = useState(false)

  function reset() {
    setName("")
    setColor("")
    setIsAdding(false)
  }

  async function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return

    setLoading(true)
    try {
      await onAdd({ name: trimmed, color: color || undefined })
      reset()
    } catch (err) {
      console.error("Failed to create tag:", err)
    } finally {
      setLoading(false)
    }
  }

  if (!isAdding) {
    return (
      <Button
        variant="default"
        size="lg"
        className="h-8 text-sm justify-start gap-2 w-fit"
        onClick={() => setIsAdding(true)}
      >
        <Plus className="size-3.5" /> Add tag
      </Button>
    )
  }

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-2">
      <ColorPicker
        value={color}
        onChange={setColor}
        side="bottom"
      />
      <Input
        autoFocus
        placeholder="Tag name…"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
        disabled={loading}
        className="h-8 text-sm flex-1"
      />
      <div className="flex items-center gap-0.5">
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={handleSubmit}
          disabled={!name.trim() || loading}
          title="Save"
        >
          <Check className="size-4" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={reset}
          disabled={loading}
          title="Cancel"
        >
          <X className="size-4" />
        </Button>
      </div>
    </div>
  )
}