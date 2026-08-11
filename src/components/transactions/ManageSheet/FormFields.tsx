// FormFields.tsx
"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon, AlertCircle, BanknoteIcon, DollarSign, CircleCheck, Wand2 } from "lucide-react"
import { Label } from "@/src/components/ui/label"
import { Textarea } from "@/src/components/ui/textarea"
import { Calendar } from "@/src/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover"
import { cn } from "@/src/lib/utils"
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs"
import { InputGroup, InputGroupAddon, InputGroupInput } from "../../ui/input-group"
import { TransactionAccountPicker } from "./AccountPicker"
import { CategoryPicker } from "./CategoryPicker"
import { MerchantPicker } from "./MerchantPicker"
import { RecurringSection } from "./RecurringSection"
import { SplitSection } from "./SplitSection"
import { TagPicker } from "./TagPicker"
import { TRANSACTION_TYPE_LABELS } from "@/src/constants/transactions"
import type { TransactionFormData, TransactionType } from "@/src/types/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import type { Tag } from "@/generated/prisma/client"
import { Separator } from "../../ui/separator"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select"
import { useRulePreview, type RulePreviewResult, type RuleClearResult } from "@/src/hooks/use-rule-preview"

export function FieldError({ msg }: { msg: string | undefined }) {
  if (!msg) return null
  return (
    <p className="flex items-center gap-1 text-[11px] text-destructive">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {msg}
    </p>
  )
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
      {children}
    </p>
  )
}

const NOTE_MAX = 280

const STATUS_OPTIONS: { value: string; label: string; className: string }[] = [
  { value: "REVIEWED", label: "Reviewed",   className: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"},
  { value: "PENDING",  label: "Pending",   className: "bg-green-500/10 text-green-400 border-green-500/20"},
  { value: "FLAGGED",  label: "Flagged",      className: "bg-red-500/10 text-red-400 border-red-500/20"},
  { value: "HIDDEN",   label: "Hidden", className: "bg-muted text-muted-foreground border-border"},
]

export interface SplitRow {
  categoryId: string
  amount:     string
  note:       string
}

export interface TransactionFormFieldsProps {
  data:             TransactionFormData
  errors:           Partial<Record<keyof TransactionFormData, string>>
  recurringErrors:  Partial<Record<keyof RecurringUIData, string>>
  activeAccounts:   SerializedAccount[]
  categories:       Category[]
  recentMerchants:  string[]
  tags:             Tag[]
  recurring:        RecurringUIData
  splitEnabled:     boolean
  splits:           SplitRow[]
  tagIds:           string[]
  typeTabs:         TransactionType[]
  isTransfer:       boolean
  isOverdraft:      boolean
  fromAccount:      SerializedAccount | undefined
  mode:             "add" | "edit"
  submitted:        boolean
  onTypeChange:     (type: TransactionType) => void
  onTouch:          (key: keyof TransactionFormData) => void
  onSet:            (key: keyof TransactionFormData, value: any) => void
  onRecurringSet:   (patch: Partial<RecurringUIData>) => void
  onSplitToggle:    (enabled: boolean) => void
  onSplitsChange:   (splits: SplitRow[]) => void
  onTagsChange:     (ids: string[]) => void
}

export function TransactionFormFields({
  data, errors, recurringErrors,
  activeAccounts, categories, recentMerchants, tags,
  recurring, splitEnabled, splits, tagIds,
  typeTabs, isTransfer, isOverdraft, fromAccount, mode,
  submitted,
  onTypeChange, onTouch, onSet, onRecurringSet,
  onSplitToggle, onSplitsChange, onTagsChange,
}: TransactionFormFieldsProps) {
  const selectedDate = data.date ? new Date(data.date + "T00:00:00") : undefined
  const status = ((data as any).status as string | undefined) ?? "PENDING"

  // ── Rule preview (add mode only) ────────────────────────────────────────────
  const handleRuleApply = React.useCallback((result: RulePreviewResult) => {
    if (result.categoryId)     onSet("categoryId", result.categoryId)
    if (result.status)         onSet("status" as any, result.status)
    if (result.note)           onSet("note", result.note)
    if (result.name)           onSet("name", result.name)
    if (result.tagIds?.length) onTagsChange([...new Set([...tagIds, ...result.tagIds])])
  }, [onSet, onTagsChange, tagIds])

  const handleRuleClear = React.useCallback((fields: RuleClearResult) => {
    if (fields.categoryId) onSet("categoryId", "")
    if (fields.status)     onSet("status" as any, "PENDING")
    if (fields.note)       onSet("note", "")
    if (fields.name)       onSet("name", "")
    if (fields.tagIds?.length) {
      onTagsChange(tagIds.filter(id => !fields.tagIds!.includes(id)))
    }
  }, [onSet, onTagsChange, tagIds])

  const { appliedRule } = useRulePreview(
    mode === "add" ? data : ({} as TransactionFormData),
    handleRuleApply,
    handleRuleClear,
  )

  return (
    <div className="flex flex-col gap-5">

      {/* 1. Type */}
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium">Type of Transaction</Label>
        <Tabs value={data.type} onValueChange={v => onTypeChange(v as TransactionType)} className="w-full">
          <TabsList className="w-full">
            {typeTabs.map(type => (
              <TabsTrigger key={type} value={type} className="flex-1 h-8">
                {TRANSACTION_TYPE_LABELS[type]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {submitted && <FieldError msg={errors.type} />}
      </div>

      {/* 3. Amount */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-amount" className="text-xs font-medium">
            {isTransfer ? "Amount sent" : "Amount"}
          </Label>
          {submitted && <FieldError msg={errors.amount} />}
        </div>
        <InputGroup className={cn(submitted && errors.amount && "border-destructive focus-within:ring-destructive")}>
          <InputGroupAddon>
            <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            id="tx-amount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={data.amount}
            onChange={e => onSet("amount", e.target.value)}
            onBlur={() => onTouch("amount")}
            className="mx-2"
          />
        </InputGroup>
      </div>

      {/* Transfer fee */}
      {isTransfer && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-fee" className="text-xs font-medium">
            Transfer fee <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <InputGroup>
            <InputGroupAddon>
              <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              id="tx-fee"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={data.transferFee ?? ""}
              onChange={e => onSet("transferFee", e.target.value)}
            />
          </InputGroup>
        </div>
      )}

      {/* 4. Merchant / Payee (non-transfer) */}
      {!isTransfer && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium">
            Merchant / Payee <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <MerchantPicker
            value={data.name ?? ""}
            onChange={v => onSet("name", v)}
            suggestions={recentMerchants}
          />
        </div>
      )}

      {/* Rule applied badge */}
      {mode === "add" && !isTransfer && appliedRule && (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground bg-muted/50 border border-border rounded-md px-2.5 py-1.5 -mt-2">
          <Wand2 className="size-3 shrink-0 text-primary" />
          <span>Rule <span className="font-medium text-foreground">&quot;{appliedRule}&quot;</span> auto-filled some fields — you can still change them</span>
        </div>
      )}

      {/* 5. Date */}
      <div className="flex flex-row items-center gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Date</Label>
            {submitted && <FieldError msg={errors.date} />}
          </div>
          <Popover>
            <InputGroup>
              <InputGroupAddon>
                <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="input-group-control"
                  onBlur={() => onTouch("date")}
                  className={cn(
                    "flex h-9 w-full items-center px-3 text-left text-sm outline-none",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Pick a date"}
                </button>
              </PopoverTrigger>
            </InputGroup>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={d => onSet("date", d ? format(d, "yyyy-MM-dd") : "")}
                defaultMonth={selectedDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        {/* 2. Status */}
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <Label className="text-xs font-medium">Status</Label>
          <InputGroup>
            <InputGroupAddon>
              <CircleCheck className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <Select value={status} onValueChange={v => onSet("status" as any, v)}>
              <SelectTrigger className="w-full h-9 text-sm border-0 rounded-l-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>
                    <span className="text-foreground">{opt.label}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </InputGroup>
        </div>
      </div>

      {/* 6. Account(s) */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">{isTransfer ? "From account" : "Account"}</Label>
          {submitted && <FieldError msg={errors.accountId} />}
        </div>
        <div onBlur={() => onTouch("accountId")}>
          <TransactionAccountPicker
            accounts={activeAccounts}
            value={data.accountId}
            onChange={v => onSet("accountId", v)}
            placeholder="Select account"
            error={submitted ? errors.accountId : undefined}
          />
        </div>
      </div>

      {isTransfer && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">To account</Label>
            {submitted && <FieldError msg={errors.toAccountId} />}
          </div>
          <div onBlur={() => onTouch("toAccountId")}>
            <TransactionAccountPicker
              accounts={activeAccounts}
              value={data.toAccountId ?? ""}
              onChange={v => onSet("toAccountId", v)}
              exclude={data.accountId}
              placeholder="Select destination account"
              error={submitted ? errors.toAccountId : undefined}
            />
          </div>
        </div>
      )}

      {/* 7. Category (non-transfer, non-split) */}
      {!isTransfer && !splitEnabled && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Category</Label>
            {submitted && <FieldError msg={errors.categoryId} />}
            {categories.filter(c => !c.parentId).length === 0 && (
              <span className="text-[10px] text-muted-foreground">
                No categories yet — add one in Settings
              </span>
            )}
          </div>
          <div onBlur={() => onTouch("categoryId")}>
            <CategoryPicker
              categories={categories}
              value={data.categoryId}
              onChange={v => onSet("categoryId", v)}
              filterType={data.type as TransactionType | ""}
              error={submitted ? errors.categoryId : undefined}
            />
          </div>
        </div>
      )}

      {/* 8. Tags (non-transfer) */}
      {!isTransfer && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium">
            Tags <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <TagPicker tags={tags} value={tagIds} onChange={onTagsChange} />
        </div>
      )}

      {/* 9. Note */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-note" className="text-xs font-medium">
            Note <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <span className={cn(
            "text-[10px] font-mono",
            (data.note?.length ?? 0) > NOTE_MAX * 0.9 ? "text-destructive" : "text-muted-foreground"
          )}>
            {data.note?.length ?? 0}/{NOTE_MAX}
          </span>
        </div>
        <Textarea
          id="tx-note"
          placeholder="Add a note…"
          value={data.note}
          onChange={e => { if (e.target.value.length <= NOTE_MAX) onSet("note", e.target.value) }}
          rows={3}
          className="resize-none"
        />
      </div>

      {/* 10 & 11. Split + Recurring (non-transfer) */}
      {!isTransfer && (
        <div className="flex flex-col gap-4">
          <SplitSection
            enabled={splitEnabled}
            splits={splits}
            totalAmount={parseFloat(data.amount) || 0}
            categories={categories}
            filterType={data.type as TransactionType | ""}
            onToggle={onSplitToggle}
            onChange={onSplitsChange}
          />
          <Separator />
          <RecurringSection
            data={recurring}
            set={onRecurringSet}
            errors={recurringErrors}
          />
        </div>
      )}

      {/* Overdraft warning */}
      {isOverdraft && fromAccount && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Exceeds account balance of{" "}
            <span className="font-medium">{fromAccount.balance.toFixed(2)}</span>
            {data.type === "TRANSFER" && (parseFloat(data.transferFee ?? "") || 0) > 0
              ? " (including transfer fee)" : ""}
          </p>
        </div>
      )}
    </div>
  )
}