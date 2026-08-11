// src/components/transactions/Form/SplitSection.tsx
"use client"

import * as React from "react"
import { Plus, Trash2, Split } from "lucide-react"
import { Switch } from "@/src/components/ui/switch"
import { Separator } from "@/src/components/ui/separator"
import { Button } from "@/src/components/ui/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "../../ui/input-group"
import { BanknoteIcon } from "lucide-react"
import { CategoryPicker } from "./CategoryPicker"
import { cn } from "@/src/lib/utils"
import type { Category } from "@/src/types/categories"
import type { TransactionType } from "@/src/types/transactions"
import { Input } from "../../ui/input"

interface SplitRow {
  categoryId: string
  amount:     string
  note:       string
}

interface SplitSectionProps {
  enabled:     boolean
  splits:      SplitRow[]
  totalAmount: number
  categories:  Category[]
  filterType:  TransactionType | ""
  onToggle:    (enabled: boolean) => void
  onChange:    (splits: SplitRow[]) => void
}

export function SplitSection({
  enabled, splits, totalAmount, categories, filterType, onToggle, onChange,
}: SplitSectionProps) {
  const splitsTotal = splits.reduce((s, r) => s + (parseFloat(r.amount) || 0), 0)
  const remaining   = Math.round((totalAmount - splitsTotal) * 100) / 100
  const isValid     = Math.abs(remaining) < 0.01

  function addRow() {
    onChange([...splits, { categoryId: "", amount: "", note: "" }])
  }

  function removeRow(i: number) {
    onChange(splits.filter((_, idx) => idx !== i))
  }

  function updateRow(i: number, patch: Partial<SplitRow>) {
    onChange(splits.map((r, idx) => idx === i ? { ...r, ...patch } : r))
  }

  return (
    <>
      {/* Toggle row — no card chrome, lives inside parent Advanced card */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Split className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-sm font-medium">Split transaction</span>
        </div>
        <Switch checked={enabled} onCheckedChange={onToggle} />
      </div>

      {enabled && (
        <div className="flex flex-col gap-2 mt-1">
          
          <div className={cn(
            "flex items-center justify-between rounded-lg px-3 py-2 text-xs border",
            isValid
              ? "bg-background border-border"
              : "bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
          )}>
            <span className="text-muted-foreground">Remaining</span>
            <span className={cn(
              "font-semibold font-mono",
              isValid ? "text-foreground" : "text-amber-600 dark:text-amber-400"
            )}>
              {remaining.toFixed(2)}
            </span>
          </div>
          {splits.map((row, i) => (
            <div key={i} className="flex flex-col gap-2 p-3 rounded-md border bg-background">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Split {i + 1}</span>
                <button
                  type="button"
                  onClick={() => removeRow(i)}
                  className="text-muted-foreground hover:text-destructive transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <CategoryPicker
                categories={categories}
                value={row.categoryId}
                onChange={v => updateRow(i, { categoryId: v })}
                filterType={filterType}
              />

              <div className="flex flex-row items-center gap-2">
                <InputGroup className="bg-popover">
                  <InputGroupAddon>
                    <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
                  </InputGroupAddon>
                  <InputGroupInput
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={row.amount}
                    onChange={e => updateRow(i, { amount: e.target.value })}
                  />
                </InputGroup>

                <Input
                  type="text"
                  placeholder="Note (optional)"
                  value={row.note}
                  onChange={e => updateRow(i, { note: e.target.value })}
                  className="flex h-8 w-full bg-popover"
                />
              </div>
            </div>
          ))}

          <Button type="button" variant="outline" size="sm" onClick={addRow} className="w-full">
            <Plus className="w-3.5 h-3.5 mr-1" /> Add split
          </Button>
        </div>
      )}
    </>
  )
}