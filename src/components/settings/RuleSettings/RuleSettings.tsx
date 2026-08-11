"use client"

import { useEffect, useState } from "react"
import { getRules, deleteRule, toggleRule, reorderRules, applyRulesToExisting } from "@/src/actions/rules"
import type { SerializedRule } from "@/src/actions/rules"
import { RuleRow } from "./RuleRow"
import { RuleSheet } from "./RuleSheet"
import { Button } from "@/src/components/ui/button"
import { Plus, Zap } from "lucide-react"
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
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core"
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable"
import { toast } from "sonner"

export function RulesSettings() {
  const [rules, setRules] = useState<SerializedRule[]>([])
  const [loading, setLoading] = useState(true)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editingRule, setEditingRule] = useState<SerializedRule | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<SerializedRule | null>(null)
  const [applying, setApplying] = useState(false)

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  useEffect(() => {
    getRules().then((data) => {
      setRules(data)
      setLoading(false)
    })
  }, [])

  function handleAdd() {
    setEditingRule(null)
    setSheetOpen(true)
  }

  function handleEdit(rule: SerializedRule) {
    setEditingRule(rule)
    setSheetOpen(true)
  }

  function handleSaved(rule: SerializedRule) {
    setRules((prev) => {
      const idx = prev.findIndex((r) => r.id === rule.id)
      if (idx === -1) return [...prev, rule]
      return prev.map((r) => (r.id === rule.id ? rule : r))
    })
    setSheetOpen(false)
  }

  async function handleToggle(id: string) {
    const optimistic = rules.map((r) => (r.id === id ? { ...r, isActive: !r.isActive } : r))
    setRules(optimistic)
    try {
      const updated = await toggleRule(id)
      setRules((prev) => prev.map((r) => (r.id === updated.id ? updated : r)))
    } catch {
      setRules(rules)
      toast.error("Failed to toggle rule")
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setRules((prev) => prev.filter((r) => r.id !== deleteTarget.id))
    try {
      await deleteRule(deleteTarget.id)
      toast.success("Rule deleted")
    } catch {
      getRules().then(setRules)
      toast.error("Failed to delete rule")
    }
    setDeleteTarget(null)
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = rules.findIndex((r) => r.id === active.id)
    const newIndex = rules.findIndex((r) => r.id === over.id)
    const reordered = arrayMove(rules, oldIndex, newIndex)
    setRules(reordered)
    reorderRules(reordered.map((r) => r.id)).catch(() => {
      setRules(rules)
      toast.error("Failed to save order")
    })
  }

  async function handleApplyToExisting() {
    setApplying(true)
    try {
      const result = await applyRulesToExisting()
      toast.success(`Applied to ${result.affected} of ${result.processed} transactions`)
    } catch {
      toast.error("Failed to apply rules")
    } finally {
      setApplying(false)
    }
  }

  async function handleApplyOne(id: string) {
    try {
      const result = await applyRulesToExisting(id)
      toast.success(`Applied to ${result.affected} of ${result.processed} transactions`)
    } catch {
      toast.error("Failed to apply rule")
    }
  }

  if (loading) {
    return <p className="text-[13px] text-muted-foreground p-1">Loading rules…</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-md font-bold text-foreground">Rules</h3>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="lg"
            className="h-8 text-sm gap-1.5"
            onClick={handleApplyToExisting}
            disabled={applying || rules.filter((r) => r.isActive).length === 0}
          >
            <Zap className="size-3.5" />
            {applying ? "Applying…" : "Apply to existing"}
          </Button>
          <Button size="lg" className="h-8 text-sm gap-1.5" onClick={handleAdd}>
            <Plus className="size-3.5" /> Add rule
          </Button>
        </div>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
          <p className="text-[13px] text-muted-foreground">No rules yet. Rules automatically categorize and tag transactions as they come in.</p>
          <Button size="sm" className="mt-3 h-8 text-[13px] gap-1.5" onClick={handleAdd}>
            <Plus className="size-3.5" /> Add your first rule
          </Button>
        </div>
      ) : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={rules.map((r) => r.id)} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-2">
              {rules.map((rule) => (
                <RuleRow
                  key={rule.id}
                  rule={rule}
                  onEdit={handleEdit}
                  onDelete={setDeleteTarget}
                  onToggle={handleToggle}
                  onApply={handleApplyOne}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      <RuleSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        rule={editingRule}
        onSaved={handleSaved}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{deleteTarget?.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This rule will stop running on new transactions. Transactions already processed won't be changed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}