"use client"

import { useEffect, useState } from "react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import { Switch } from "@/src/components/ui/switch"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select"
import { Plus, Trash2, AlertCircle } from "lucide-react"
import { createRule, updateRule } from "@/src/actions/rules"
import type { SerializedRule, RuleConditionInput, RuleActionInput } from "@/src/actions/rules"
import type { RuleConditionField, RuleConditionOperator, RuleActionType } from "@/generated/prisma/client"
import { getCategoriesWithChildren } from "@/src/actions/categories"
import { getAccounts } from "@/src/actions/accounts"
import { getTags } from "@/src/actions/tags"
import { CategoryPicker } from "@/src/components/transactions/ManageSheet/CategoryPicker"
import { TagPicker } from "@/src/components/transactions/ManageSheet/TagPicker"
import { TransactionAccountPicker } from "@/src/components/transactions/ManageSheet/AccountPicker"
import type { Category } from "@/src/types/categories"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Tag } from "@/generated/prisma/client"
import { toast } from "sonner"

// ─── Constants ───────────────────────────────────────────────────────────────

const FIELDS: { value: RuleConditionField; label: string }[] = [
  { value: "MERCHANT_NAME", label: "Merchant name" },
  { value: "AMOUNT",        label: "Amount" },
  { value: "ACCOUNT_ID",    label: "Account" },
  { value: "CATEGORY_ID",   label: "Category" },
]

const OPERATORS_BY_FIELD: Record<RuleConditionField, { value: RuleConditionOperator; label: string }[]> = {
  MERCHANT_NAME: [
    { value: "CONTAINS", label: "contains" },
    { value: "EQUALS",   label: "is exactly" },
  ],
  AMOUNT: [
    { value: "EQUALS",       label: "equals" },
    { value: "GREATER_THAN", label: "greater than" },
    { value: "LESS_THAN",    label: "less than" },
  ],
  ACCOUNT_ID:  [{ value: "EQUALS", label: "is" }],
  CATEGORY_ID: [{ value: "EQUALS", label: "is" }],
}

const ACTION_TYPES: { value: RuleActionType; label: string }[] = [
  { value: "SET_CATEGORY",      label: "Set category" },
  { value: "ADD_TAG",           label: "Add tag" },
  { value: "SET_MERCHANT_NAME", label: "Set merchant name" },
  { value: "SET_NOTE",          label: "Set note" },
  { value: "SET_STATUS",        label: "Set status" },
  { value: "LINK_GOAL",         label: "Link goal" },
  { value: "HIDE",              label: "Hide transaction" },
]

const STATUS_OPTIONS = [
  { value: "PENDING",  label: "Pending" },
  { value: "REVIEWED", label: "Reviewed" },
  { value: "FLAGGED",  label: "Flagged" },
  { value: "HIDDEN",   label: "Hidden" },
]

// ─── Draft types ─────────────────────────────────────────────────────────────

type DraftCondition = RuleConditionInput & { _id: string }
type DraftAction    = RuleActionInput    & { _id: string }

let _seq = 0
function uid() { return `_${++_seq}` }

function defaultCondition(): DraftCondition {
  return { _id: uid(), groupId: uid(), field: "MERCHANT_NAME", operator: "CONTAINS", value: "", isActive: true }
}

function defaultAction(): DraftAction {
  return { _id: uid(), type: "SET_CATEGORY", value: "", isActive: true }
}

function fromRule(rule: SerializedRule): { conditions: DraftCondition[]; actions: DraftAction[] } {
  return {
    conditions: rule.conditions.map((c) => ({ ...c, _id: uid() })),
    actions:    rule.actions.map((a)    => ({ ...a, _id: uid() })),
  }
}

// ─── Component ───────────────────────────────────────────────────────────────

export function RuleSheet({
  open,
  onOpenChange,
  rule,
  onSaved,
}: {
  open:         boolean
  onOpenChange: (open: boolean) => void
  rule:         SerializedRule | null
  onSaved:      (rule: SerializedRule) => void
}) {
  const [name,        setName]        = useState("")
  const [isActive,    setIsActive]    = useState(true)
  const [stopOnMatch, setStopOnMatch] = useState(false)
  const [conditions,  setConditions]  = useState<DraftCondition[]>([defaultCondition()])
  const [actions,     setActions]     = useState<DraftAction[]>([defaultAction()])
  const [saving,      setSaving]      = useState(false)
  const [error,       setError]       = useState<string | null>(null)

  const [categories, setCategories] = useState<Category[]>([])
  const [accounts,   setAccounts]   = useState<SerializedAccount[]>([])
  const [tags,       setTags]       = useState<Tag[]>([])

  useEffect(() => {
    if (!open) return
    Promise.all([
      getCategoriesWithChildren(),
      getAccounts(),
      getTags(),
    ]).then(([cats, accs, tgs]) => {
      const flat: Category[] = []
      for (const g of cats) {
        flat.push(g)
        flat.push(...(g.children ?? []))
      }
      setCategories(flat)
      setAccounts(accs)
      setTags(tgs)
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    if (rule) {
      setName(rule.name)
      setIsActive(rule.isActive)
      setStopOnMatch(rule.stopOnMatch)
      const { conditions: c, actions: a } = fromRule(rule)
      setConditions(c)
      setActions(a)
    } else {
      setName("")
      setIsActive(true)
      setStopOnMatch(false)
      setConditions([defaultCondition()])
      setActions([defaultAction()])
    }
    setError(null)
  }, [open, rule])

  function addCondition() {
    setConditions((prev) => [...prev, defaultCondition()])
  }

  function removeCondition(id: string) {
    setConditions((prev) => prev.filter((c) => c._id !== id))
  }

  function updateCondition(id: string, patch: Partial<DraftCondition>) {
    setConditions((prev) =>
      prev.map((c) => {
        if (c._id !== id) return c
        const next = { ...c, ...patch }
        if (patch.field) {
          const validOps = OPERATORS_BY_FIELD[patch.field].map((o) => o.value)
          if (!validOps.includes(next.operator)) next.operator = validOps[0]
          next.value = ""
        }
        return next
      })
    )
  }

  function addAction() {
    setActions((prev) => [...prev, defaultAction()])
  }

  function removeAction(id: string) {
    setActions((prev) => prev.filter((a) => a._id !== id))
  }

  function updateAction(id: string, patch: Partial<DraftAction>) {
    setActions((prev) =>
      prev.map((a) => {
        if (a._id !== id) return a
        const next = { ...a, ...patch }
        if (patch.type) next.value = ""
        return next
      })
    )
  }

  async function handleSave() {
    setError(null)
    if (!name.trim())       { setError("Rule name is required"); return }
    if (!conditions.length) { setError("Add at least one condition"); return }
    if (!actions.length)    { setError("Add at least one action"); return }

    for (const c of conditions) {
      if (!c.value.trim()) { setError("All conditions must have a value"); return }
    }
    for (const a of actions) {
      if (a.type !== "HIDE" && !a.value.trim()) {
        setError("All actions must have a value"); return
      }
    }

    setSaving(true)
    try {
      const payload = {
        name:        name.trim(),
        isActive,
        stopOnMatch,
        conditions:  conditions.map(({ _id: _, ...c }) => c),
        actions:     actions.map(({ _id: _, ...a }) => a),
      }
      const saved = rule
        ? await updateRule(rule.id, payload)
        : await createRule(payload)
      onSaved(saved)
      toast.success(rule ? "Rule updated" : "Rule created")
    } catch (err: any) {
      setError(err.message ?? "Something went wrong")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:min-w-lg flex flex-col gap-0 p-0">
        <SheetHeader className="px-5 py-4 border-b border-border">
          <SheetTitle className="text-[15px]">{rule ? "Edit rule" : "New rule"}</SheetTitle>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-[12px] text-muted-foreground">Rule name</Label>
              <Input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Tag groceries"
                className="h-8 text-[13px]"
              />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] font-medium">Active</p>
                <p className="text-[11px] text-muted-foreground">Run on new transactions</p>
              </div>
              <Switch checked={isActive} onCheckedChange={setIsActive} />
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] font-medium">Stop on match</p>
                <p className="text-[11px] text-muted-foreground">Skip lower-priority rules if this matches</p>
              </div>
              <Switch checked={stopOnMatch} onCheckedChange={setStopOnMatch} />
            </div>
          </div>

          {/* Conditions */}
          <div className="flex flex-col gap-2">
            <Label className="text-[12px] text-muted-foreground uppercase tracking-wide">
              Conditions
              <span className="ml-1 font-normal normal-case">(all must match)</span>
            </Label>
            <div className="flex flex-col gap-2">
              {conditions.map((cond) => (
                <ConditionRow
                  key={cond._id}
                  condition={cond}
                  accounts={accounts}
                  categories={categories}
                  onChange={(patch) => updateCondition(cond._id, patch)}
                  onRemove={() => removeCondition(cond._id)}
                  removable={conditions.length > 1}
                />
              ))}
            </div>
            <Button variant="outline" size="lg" className="h-8 text-sm gap-1.5 w-fit" onClick={addCondition}>
              <Plus className="size-3.5" /> Add condition
            </Button>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <Label className="text-[12px] text-muted-foreground uppercase tracking-wide">Actions</Label>
            <div className="flex flex-col gap-2">
              {actions.map((action) => (
                <ActionRow
                  key={action._id}
                  action={action}
                  categories={categories}
                  accounts={accounts}
                  tags={tags}
                  onChange={(patch) => updateAction(action._id, patch)}
                  onRemove={() => removeAction(action._id)}
                  removable={actions.length > 1}
                />
              ))}
            </div>
            <Button variant="outline" size="sm" className="h-8 text-[13px] gap-1.5 w-fit" onClick={addAction}>
              <Plus className="size-3.5" /> Add action
            </Button>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-[13px] text-destructive">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </div>
          )}
        </div>

        <SheetFooter className="flex flex-row px-4 py-3 border-t border-border justify-between bg-background">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button className="gap-1.5" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : rule ? "Save changes" : "Create rule"}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}

// ─── ConditionRow ─────────────────────────────────────────────────────────────

function ConditionRow({
  condition,
  accounts,
  categories,
  onChange,
  onRemove,
  removable,
}: {
  condition:  DraftCondition
  accounts:   SerializedAccount[]
  categories: Category[]
  onChange:   (patch: Partial<DraftCondition>) => void
  onRemove:   () => void
  removable:  boolean
}) {
  const operators = OPERATORS_BY_FIELD[condition.field]

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-2">
      <div className="flex items-center gap-2">
        <Select value={condition.field} onValueChange={(v) => onChange({ field: v as RuleConditionField })}>
          <SelectTrigger className="h-8 text-[13px] flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FIELDS.map((f) => (
              <SelectItem key={f.value} value={f.value} className="text-[13px]">{f.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={condition.operator} onValueChange={(v) => onChange({ operator: v as RuleConditionOperator })}>
          <SelectTrigger className="h-8 text-[13px] w-32 shrink-0">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {operators.map((o) => (
              <SelectItem key={o.value} value={o.value} className="text-[13px]">{o.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {removable && (
          <Button size="icon-xs" variant="ghost" className="text-muted-foreground shrink-0" onClick={onRemove}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      <div>
        {condition.field === "ACCOUNT_ID" ? (
          <TransactionAccountPicker
            accounts={accounts}
            value={condition.value}
            onChange={(id) => onChange({ value: id })}
            placeholder="Select account…"
          />
        ) : condition.field === "CATEGORY_ID" ? (
          <CategoryPicker
            categories={categories}
            value={condition.value}
            onChange={(id) => onChange({ value: id })}
          />
        ) : (
          <Input
            value={condition.value}
            onChange={(e) => onChange({ value: e.target.value })}
            placeholder={condition.field === "AMOUNT" ? "e.g. 50" : "Enter value…"}
            className="h-8 text-[13px]"
            type={condition.field === "AMOUNT" ? "number" : "text"}
          />
        )}
      </div>
    </div>
  )
}

// ─── ActionRow ───────────────────────────────────────────────────────────────

function ActionRow({
  action,
  categories,
  accounts,
  tags,
  onChange,
  onRemove,
  removable,
}: {
  action:     DraftAction
  categories: Category[]
  accounts:   SerializedAccount[]
  tags:       Tag[]
  onChange:   (patch: Partial<DraftAction>) => void
  onRemove:   () => void
  removable:  boolean
}) {
  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-border bg-card p-2">
      <div className="flex items-center gap-2">
        <Select value={action.type} onValueChange={(v) => onChange({ type: v as RuleActionType })}>
          <SelectTrigger className="h-8 text-[13px] flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {ACTION_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value} className="text-[13px]">{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {removable && (
          <Button size="icon-xs" variant="ghost" className="text-muted-foreground shrink-0" onClick={onRemove}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      <ActionValueInput
        action={action}
        categories={categories}
        accounts={accounts}
        tags={tags}
        onChange={onChange}
      />
    </div>
  )
}

function ActionValueInput({
  action,
  categories,
  tags,
  onChange,
}: {
  action:     DraftAction
  categories: Category[]
  accounts:   SerializedAccount[]
  tags:       Tag[]
  onChange:   (patch: Partial<DraftAction>) => void
}) {
  switch (action.type) {
    case "SET_CATEGORY":
      return (
        <CategoryPicker
          categories={categories}
          value={action.value}
          onChange={(id) => onChange({ value: id, categoryId: id || null })}
        />
      )

    case "ADD_TAG":
      // TagPicker is multi-select; rules store one tag per action row.
      // Wrap/unwrap so the picker works while value stays a single ID.
      return (
        <TagPicker
          tags={tags}
          value={action.value ? [action.value] : []}
          onChange={(ids) => onChange({ value: ids[ids.length - 1] ?? "" })}
          placeholder="Select tag…"
        />
      )

    case "SET_MERCHANT_NAME":
      return (
        <Input
          value={action.value}
          onChange={(e) => onChange({ value: e.target.value })}
          placeholder="New merchant name"
          className="h-8 text-[13px]"
        />
      )

    case "SET_NOTE":
      return (
        <Input
          value={action.value}
          onChange={(e) => onChange({ value: e.target.value })}
          placeholder="Note text"
          className="h-8 text-[13px]"
        />
      )

    case "SET_STATUS":
      return (
        <Select value={action.value} onValueChange={(v) => onChange({ value: v })}>
          <SelectTrigger className="h-8 text-[13px] w-full">
            <SelectValue placeholder="Select status…" />
          </SelectTrigger>
          <SelectContent>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value} className="text-[13px]">{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )

    case "LINK_GOAL":
      return (
        <Input
          value={action.value}
          onChange={(e) => onChange({ value: e.target.value })}
          placeholder="Goal ID"
          className="h-8 text-[13px]"
        />
      )

    case "HIDE":
      return (
        <p className="text-[12px] text-muted-foreground px-1">
          Transaction will be hidden from default views
        </p>
      )

    default:
      return null
  }
}