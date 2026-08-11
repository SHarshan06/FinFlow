"use client"

import { useSortable } from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { Button } from "@/src/components/ui/button"
import { Switch } from "@/src/components/ui/switch"
import { GripVertical, Pencil, Trash2, StopCircle, Zap } from "lucide-react"
import type { SerializedRule } from "@/src/actions/rules"
import type { RuleConditionField, RuleConditionOperator } from "@/generated/prisma/client"

const FIELD_LABEL: Record<RuleConditionField, string> = {
  MERCHANT_NAME: "Merchant",
  AMOUNT:        "Amount",
  CATEGORY_ID:   "Category",
  ACCOUNT_ID:    "Account",
}

const OPERATOR_LABEL: Record<RuleConditionOperator, string> = {
  CONTAINS:     "contains",
  EQUALS:       "is",
  GREATER_THAN: ">",
  LESS_THAN:    "<",
}

export function RuleRow({
  rule,
  onEdit,
  onDelete,
  onToggle,
  onApply,
}: {
  rule:     SerializedRule
  onEdit:   (rule: SerializedRule) => void
  onDelete: (rule: SerializedRule) => void
  onToggle: (id: string) => void
  onApply:  (id: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: rule.id })

  const style = {
    transform:  CSS.Transform.toString(transform),
    transition,
    opacity:    isDragging ? 0.5 : 1,
  }

  const activeConditions = rule.conditions.filter((c) => c.isActive)
  const activeActions    = rule.actions.filter((a) => a.isActive)

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border bg-card transition-colors ${
        rule.isActive ? "border-border" : "border-border opacity-60"
      }`}
    >
      <div className="flex items-center gap-2 px-2 py-2">
        <button
          {...attributes}
          {...listeners}
          className="cursor-grab text-muted-foreground touch-none shrink-0"
        >
          <GripVertical className="size-4" />
        </button>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium truncate">{rule.name}</p>
          <p className="text-xs text-muted-foreground truncate">
            {activeConditions.length === 0 ? (
              <span className="text-destructive">No conditions</span>
            ) : (
              activeConditions.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && <span className="mx-1 opacity-40">·</span>}
                  <span>
                    {FIELD_LABEL[c.field]} {OPERATOR_LABEL[c.operator]} &quot;{c.value}&quot;
                  </span>
                </span>
              ))
            )}
            {activeActions.length > 0 && (
              <span className="ml-1">
                → {activeActions.map((a) => a.displayValue).join(", ")}
              </span>
            )}
          </p>
        </div>

        {rule.stopOnMatch && (
          <span className="shrink-0 flex items-center gap-1 text-[11px] text-muted-foreground border border-border rounded px-1.5 py-0.5">
            <StopCircle className="size-3" /> Stop
          </span>
        )}

        <Switch
          checked={rule.isActive}
          onCheckedChange={() => onToggle(rule.id)}
          className="shrink-0"
        />

        <div className="flex items-center gap-0.5 shrink-0">
          <Button
            size="icon-sm"
            variant="ghost"
            title="Apply to existing transactions"
            disabled={!rule.isActive}
            onClick={() => onApply(rule.id)}
          >
            <Zap className="size-3.5" />
          </Button>
          <Button size="icon-sm" variant="ghost" onClick={() => onEdit(rule)}>
            <Pencil className="size-3.5" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            className="text-destructive"
            onClick={() => onDelete(rule)}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  )
}