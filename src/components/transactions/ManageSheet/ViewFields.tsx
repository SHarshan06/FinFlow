// ViewFields.tsx
"use client"

import * as React from "react"
import { format } from "date-fns"
import * as LucideIcons from "lucide-react"
import { CalendarIcon, AlertCircle, BanknoteIcon, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, ChevronDown, CircleCheck } from "lucide-react"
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
import { FieldError } from "./FormFields"
import { TRANSACTION_TYPE_LABELS } from "@/src/constants/transactions"
import type { TransactionFormData, TransactionType } from "@/src/types/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import type { Tag } from "@/generated/prisma/client"
import type { SplitRow } from "./FormFields"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select"
import { Card, CardContent } from "../../ui/card"
import { Separator } from "../../ui/separator"

const NOTE_MAX = 280

const TYPE_CONFIG: Record<string, {
  icon: React.ElementType
  amountClass: string
  bgClass: string
  prefix: string
}> = {
  INCOME:   { icon: ArrowDownLeft,  amountClass: "text-emerald-600 dark:text-emerald-400", bgClass: "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400", prefix: "+" },
  EXPENSE:  { icon: ArrowUpRight,   amountClass: "text-rose-600 dark:text-rose-400",       bgClass: "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",             prefix: "−" },
  TRANSFER: { icon: ArrowLeftRight, amountClass: "text-blue-600 dark:text-blue-400",       bgClass: "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",             prefix: ""  },
}

const STATUS_OPTIONS: { value: string; label: string; className: string }[] = [
  { value: "REVIEWED",   label: "Reviewed",  className: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"},
  { value: "PENDING",    label: "Pending",   className: "bg-green-500/10 text-green-400 border-green-500/20"},
  { value: "FLAGGED",    label: "Flagged",   className: "bg-red-500/10 text-red-400 border-red-500/20"},
  { value: "HIDDEN",     label: "Hidden",    className: "bg-muted text-muted-foreground border-border"},
]

function InlineRow({
  label, error, children, className
}: {
  label: string
  error?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col py-3 border-b border-border/50 last:border-0", className)}>
      <div className="flex items-center gap-4">
        <div className="w-28 shrink-0">
          <span className="text-xs text-muted-foreground select-none">{label}</span>
        </div>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          {children}
          {error && <FieldError msg={error} />}
        </div>
      </div>
    </div>
  )
}

export interface TransactionViewFieldsProps {
  data:                TransactionFormData
  errors:              Partial<Record<keyof TransactionFormData, string>>
  recurringErrors:     Partial<Record<keyof RecurringUIData, string>>
  activeAccounts:      SerializedAccount[]
  categories:          Category[]
  recentMerchants:     string[]
  tags:                Tag[]
  recurring:           RecurringUIData
  splitEnabled:        boolean
  splits:              SplitRow[]
  tagIds:              string[]
  typeTabs:            TransactionType[]
  isTransfer:          boolean
  isOverdraft:         boolean
  fromAccount:         SerializedAccount | undefined
  showRecurringInEdit: boolean
  submitted:           boolean
  onTypeChange:        (type: TransactionType) => void
  onTouch:             (key: keyof TransactionFormData) => void
  onSet:               (key: keyof TransactionFormData, value: any) => void
  onRecurringSet:      (patch: Partial<RecurringUIData>) => void
  onSplitToggle:       (enabled: boolean) => void
  onSplitsChange:      (splits: SplitRow[]) => void
  onTagsChange:        (ids: string[]) => void
}

export function TransactionViewFields({
  data, errors, recurringErrors,
  activeAccounts, categories, recentMerchants, tags,
  recurring, splitEnabled, splits, tagIds,
  typeTabs, isTransfer, isOverdraft, fromAccount, showRecurringInEdit,
  submitted,
  onTypeChange, onTouch, onSet, onRecurringSet,
  onSplitToggle, onSplitsChange, onTagsChange,
}: TransactionViewFieldsProps) {
  const selectedDate = data.date ? new Date(data.date + "T00:00:00") : undefined
  const config = TYPE_CONFIG[data.type] ?? TYPE_CONFIG.EXPENSE
  const TypeIcon = config.icon

  const selectedCategory = categories.find(c => c.id === data.categoryId)
  const parentCategory   = selectedCategory?.parentId
    ? categories.find(c => c.id === selectedCategory.parentId)
    : null
  const displayCategory  = selectedCategory
    ? parentCategory
      ? `${parentCategory.name} · ${selectedCategory.name}`
      : selectedCategory.name
    : null

  const fromAccountName = fromAccount?.name ?? null
  const status = ((data as any).status as string | undefined) ?? "PENDING"

  return (
    <div className="flex flex-col">
      {/* ── Summary card ── */}
      <Card className="mb-2 p-0">
        <CardContent className="p-4 flex flex-col gap-3">
          {/* Row 1: icon + name/date left, amount right */}
          <div className="flex items-center gap-3">
            {(() => {
              const catColor = selectedCategory?.color ?? (
                data.type === "INCOME" ? "#10b981" : data.type === "EXPENSE" ? "#f43f5e" : "#3b82f6"
              )
              const CatIcon = selectedCategory?.icon
                ? ((LucideIcons as any)[selectedCategory.icon] as React.ElementType) ?? TypeIcon
                : TypeIcon
              return (
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
                  style={{ backgroundColor: catColor + "22", color: catColor }}
                >
                  <CatIcon className="w-4 h-4" />
                </div>
              )
            })()}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">
                {data.name?.trim() || selectedCategory?.name || TRANSACTION_TYPE_LABELS[data.type as TransactionType] || "Transaction"}
              </p>
              <p className="text-xs text-muted-foreground">
                {selectedDate ? format(selectedDate, "EEE, MMM d, yyyy") : "No date"}
              </p>
            </div>
            <div className="flex flex-col items-end gap-0.5 shrink-0">
              <span className={cn("text-xl font-bold font-mono", config.amountClass)}>
                {config.prefix}${parseFloat(data.amount || "0").toFixed(2)}
              </span>
            </div>
          </div>

          {/* Divider */}
          <Separator />

          {/* Row 2: category left, account right */}
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">
              {displayCategory ?? "—"}
            </span>
            {isTransfer ? (
              <span className="text-xs text-muted-foreground">
                {fromAccount?.name ?? "—"} → {activeAccounts.find(a => a.id === data.toAccountId)?.name ?? "—"}
              </span>
            ) : (
              fromAccount && <span className="text-xs text-muted-foreground">{fromAccount.name}</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Editable fields ── */}
      <div className="flex flex-col">

        <InlineRow label="Type of Transaction" error={errors.type}>
          <Tabs value={data.type} onValueChange={v => onTypeChange(v as TransactionType)}>
            <TabsList className="w-full">
              {typeTabs.map(type => (
                <TabsTrigger key={type} value={type} className="flex-1 text-xs">
                  {TRANSACTION_TYPE_LABELS[type]}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </InlineRow>

        {/* Status */}
        <InlineRow label="Status">
          <InputGroup>
            <InputGroupAddon>
              <CircleCheck className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <Select value={status} onValueChange={v => onSet("status" as any, v)}>
              <SelectTrigger className="w-full h-9 text-sm border-0">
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
        </InlineRow>

        {/* Merchant */}
        {!isTransfer && (
          <InlineRow label="Merchant / Payee">
            <MerchantPicker
              value={data.name ?? ""}
              onChange={v => onSet("name", v)}
              suggestions={recentMerchants}
            />
          </InlineRow>
        )}

        {/* Amount */}
        <InlineRow label="Amount" error={errors.amount}>
          <InputGroup className={cn(submitted && errors.amount && "border-destructive")}>
            <InputGroupAddon>
              <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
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
        </InlineRow>

        {/* Date */}
        <InlineRow label="Date" error={errors.date}>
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
        </InlineRow>

        {/* Account */}
        <InlineRow label={isTransfer ? "From" : "Account"} error={errors.accountId}>
          <div onBlur={() => onTouch("accountId")}>
            <TransactionAccountPicker
              accounts={activeAccounts}
              value={data.accountId}
              onChange={v => onSet("accountId", v)}
              placeholder="Select account"
              error={submitted ? errors.accountId : undefined}
            />
          </div>
        </InlineRow>

        {isTransfer && (
          <InlineRow label="To" error={errors.toAccountId}>
            <div onBlur={() => onTouch("toAccountId")}>
              <TransactionAccountPicker
                accounts={activeAccounts}
                value={data.toAccountId ?? ""}
                onChange={v => onSet("toAccountId", v)}
                exclude={data.accountId}
                placeholder="Select destination"
                error={submitted ? errors.toAccountId : undefined}
              />
            </div>
          </InlineRow>
        )}

        {isTransfer && (
          <InlineRow label="Fee">
            <InputGroup className="shadow-none hover:bg-muted/50 transition-colors">
              <InputGroupAddon>
                <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00 (optional)"
                value={data.transferFee ?? ""}
                onChange={e => onSet("transferFee", e.target.value)}
              />
            </InputGroup>
          </InlineRow>
        )}

        {/* Category */}
        {!isTransfer && !splitEnabled && (
          <InlineRow label="Category" error={errors.categoryId}>
            <div onBlur={() => onTouch("categoryId")}>
              <CategoryPicker
                categories={categories}
                value={data.categoryId}
                onChange={v => onSet("categoryId", v)}
                filterType={data.type as TransactionType | ""}
                error={submitted ? errors.categoryId : undefined}
              />
            </div>
          </InlineRow>
        )}

        {/* Tags */}
        {!isTransfer && (
          <InlineRow label="Tags">
            <TagPicker tags={tags} value={tagIds} onChange={onTagsChange} />
          </InlineRow>
        )}

        {/* Note */}
        <InlineRow label="Note">
          <div className="relative">
            <Textarea
              placeholder="Add a note…"
              value={data.note}
              onChange={e => {
                if (e.target.value.length <= NOTE_MAX) onSet("note", e.target.value)
              }}
              rows={2}
              className="resize-none"
            />
            <span className={cn(
              "absolute bottom-1 right-2 text-[10px] font-mono pointer-events-none",
              (data.note?.length ?? 0) > NOTE_MAX * 0.9 ? "text-destructive" : "text-muted-foreground/50"
            )}>
              {data.note?.length ?? 0}/{NOTE_MAX}
            </span>
          </div>
        </InlineRow>
      </div>

      {/* Split + Recurring */}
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
          {showRecurringInEdit && (
            <>
              <div className="h-px bg-border" />
              <RecurringSection
                data={recurring}
                set={onRecurringSet}
                errors={recurringErrors}
              />
            </>
          )}
        </div>
      )}

      {/* Overdraft warning */}
      {isOverdraft && fromAccount && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-3 py-2.5 mx-4 mb-4">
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