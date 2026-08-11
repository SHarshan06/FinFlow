"use client"

import * as React from "react"
import { format } from "date-fns"
import * as LucideIcons from "lucide-react"
import {
  CalendarIcon, AlertCircle, DollarSign,
  Repeat2, CalendarCheck, Hash, CircleDollarSign,
  ArrowDownLeft, ArrowUpRight, StoreIcon, CircleCheck,
  Pause,
  Play,
} from "lucide-react"
import { Textarea } from "@/src/components/ui/textarea"
import { Calendar } from "@/src/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover"
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs"
import { Separator } from "@/src/components/ui/separator"
import { Card, CardContent } from "@/src/components/ui/card"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/src/components/ui/select"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/src/components/ui/input-group"
import { cn } from "@/src/lib/utils"
import { TransactionAccountPicker } from "@/src/components/transactions/ManageSheet/AccountPicker"
import { CategoryPicker } from "@/src/components/transactions/ManageSheet/CategoryPicker"
import { TagPicker } from "@/src/components/transactions/ManageSheet/TagPicker"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { RecurringFormData } from "@/src/types/recurring"
import type { Tag } from "@/generated/prisma/client"
import { Button } from "../../ui/button"

// ── Constants ─────────────────────────────────────────────────────────────────

const NOTE_MAX = 280

const FREQUENCY_OPTIONS = [
  { value: "DAILY",     label: "Daily" },
  { value: "WEEKLY",    label: "Weekly" },
  { value: "BIWEEKLY",  label: "Every 2 weeks" },
  { value: "MONTHLY",   label: "Monthly" },
  { value: "QUARTERLY", label: "Every 3 months" },
  { value: "YEARLY",    label: "Yearly" },
  { value: "CUSTOM",    label: "Custom interval" },
]

const TYPE_CONFIG: Record<string, {
  icon: React.ElementType
  amountClass: string
  prefix: string
}> = {
  INCOME:  { icon: ArrowDownLeft, amountClass: "text-emerald-600 dark:text-emerald-400", prefix: "+" },
  EXPENSE: { icon: ArrowUpRight,  amountClass: "text-rose-600 dark:text-rose-400",       prefix: "−" },
}

type EndType = "never" | "on_date" | "after_n"

// ── Helpers ───────────────────────────────────────────────────────────────────

export function FieldError({ msg }: { msg: string | undefined }) {
  if (!msg) return null
  return (
    <p className="flex items-center gap-1 text-[11px] text-destructive">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {msg}
    </p>
  )
}

function parseDate(val: string | undefined | null): Date | undefined {
  if (!val) return undefined
  const datePart = val.slice(0, 10)
  const [y, m, d] = datePart.split("-").map(Number)
  if (!y || !m || !d) return undefined
  const date = new Date(y, m - 1, d)
  return isNaN(date.getTime()) ? undefined : date
}

function formatDate(val: string | Date | null | undefined): string {
  if (!val) return "—"
  const d = val instanceof Date ? val : new Date(val)
  return d.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" })
}

// ── InlineRow (matches TransactionViewFields) ────────────────────────────────

function InlineRow({
  label, error, children, className,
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

// ── Types ─────────────────────────────────────────────────────────────────────

export type RecurringFormErrors = Partial<Record<keyof RecurringFormData, string>>

export interface RecurringFormFieldsProps {
  data:             RecurringFormData
  errors:           RecurringFormErrors
  submitted:        boolean
  accounts:         SerializedAccount[]
  categories:       Category[]
  tags:             Tag[]
  tagIds:           string[]
  mode:             "add" | "edit"
  meta?: {
    isActive:        boolean
    lastRunAt:       string | Date | null
    nextDueAt:       string | Date | null
    occurrenceCount: number
  }
  onSet:            (key: keyof RecurringFormData, value: any) => void
  onTagsChange:     (ids: string[]) => void
  onToggle?:        () => void
  toggleLoading?:   boolean
}

export function RecurringFormFields({
  data, errors, submitted,
  accounts, categories, tags, tagIds, mode, meta,
  onSet, onTagsChange, onToggle, toggleLoading,
}: RecurringFormFieldsProps) {
  const activeAccounts = accounts.filter(a => !a.isArchived && !a.deletedAt)

  const [endType, setEndTypeState] = React.useState<EndType>(() =>
    data.endDate ? "on_date" : data.maxOccurrences ? "after_n" : "never"
  )

  function setEndType(t: EndType) {
    setEndTypeState(t)
    if (t === "never") {
      onSet("endDate", "")
      onSet("maxOccurrences", "")
    } else if (t === "on_date") {
      onSet("maxOccurrences", "")
    } else if (t === "after_n") {
      onSet("endDate", "")
    }
  }

  const startDate = parseDate(data.startDate)
  const endDate   = parseDate(data.endDate)

  const config   = TYPE_CONFIG[data.type] ?? TYPE_CONFIG.EXPENSE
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

  const selectedAccount = activeAccounts.find(a => a.id === data.accountId)
  const amountNum = parseFloat(data.amount || "0")

  return (
    <div className="flex flex-col">

      {/* ── Summary card (mirrors TransactionViewFields) ── */}
      <Card className="mb-2 p-0">
        <CardContent className="p-4 flex flex-col gap-3">
          <div className="flex items-center gap-3">
            {(() => {
              const catColor = selectedCategory?.color ?? (
                data.type === "INCOME" ? "#10b981" : "#f43f5e"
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
                {data.name?.trim() || selectedCategory?.name || "Recurring"}
              </p>
              <p className="text-xs text-muted-foreground">
                {FREQUENCY_OPTIONS.find(f => f.value === data.frequency)?.label ?? "No frequency set"}
              </p>
            </div>
            <span className={cn("text-xl font-bold font-mono", config.amountClass)}>
              {config.prefix}${amountNum.toFixed(2)}
            </span>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">{displayCategory ?? "—"}</span>
            {selectedAccount && (
              <span className="text-xs text-muted-foreground">{selectedAccount.name}</span>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Editable fields ── */}
      <div className="flex flex-col">

        {/* Type */}
        <InlineRow label="Type" error={errors.type}>
          <Tabs value={data.type} onValueChange={v => onSet("type", v)}>
            <TabsList className="w-full">
              <TabsTrigger value="INCOME"  className="flex-1 text-xs">Money In</TabsTrigger>
              <TabsTrigger value="EXPENSE" className="flex-1 text-xs">Money Out</TabsTrigger>
            </TabsList>
          </Tabs>
        </InlineRow>

        {/* Status (read-only, edit mode only — toggled via Pause/Resume buttons) */}
        {mode === "edit" && meta && (
          <InlineRow label="Status">
            <div className="flex items-center gap-2">
              <InputGroup className="bg-muted/30 flex-1">
                <InputGroupAddon>
                  <CircleCheck className="h-3.5 w-3.5 text-muted-foreground" />
                </InputGroupAddon>
                <div className="flex h-9 w-full items-center px-3 text-sm">
                  <span className={cn(
                    "inline-flex items-center gap-1.5 font-medium",
                    meta.isActive ? "text-emerald-500" : "text-muted-foreground"
                  )}>
                    <span className={cn(
                      "w-1.5 h-1.5 rounded-full",
                      meta.isActive ? "bg-emerald-500" : "bg-muted-foreground"
                    )} />
                    {meta.isActive ? "Active" : "Paused"}
                  </span>
                </div>
              </InputGroup>
              {onToggle && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  className="size-8 shrink-0 rounded-lg"
                  disabled={toggleLoading}
                  onClick={onToggle}
                  title={meta.isActive ? "Pause" : "Resume"}
                >
                  {meta.isActive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                </Button>
              )}
            </div>
          </InlineRow>
        )}

        {/* Name */}
        <InlineRow label="Name" error={errors.name}>
          <InputGroup className={cn(submitted && errors.name && "border-destructive")}>
            <InputGroupAddon>
              <StoreIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              placeholder="e.g. Netflix, Salary, Rent"
              value={data.name}
              onChange={e => onSet("name", e.target.value)}
            />
          </InputGroup>
        </InlineRow>

        {/* Amount */}
        <InlineRow label="Amount" error={errors.amount}>
          <InputGroup className={cn(submitted && errors.amount && "border-destructive")}>
            <InputGroupAddon>
              <DollarSign className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={data.amount}
              onChange={e => onSet("amount", e.target.value)}
            />
          </InputGroup>
        </InlineRow>

        {/* Account */}
        <InlineRow label="Account" error={errors.accountId}>
          <TransactionAccountPicker
            accounts={activeAccounts}
            value={data.accountId}
            onChange={v => onSet("accountId", v)}
            placeholder="Select account"
            error={submitted ? errors.accountId : undefined}
          />
        </InlineRow>

        {/* Category */}
        <InlineRow label="Category" error={errors.categoryId}>
          <CategoryPicker
            categories={categories}
            value={data.categoryId}
            onChange={v => onSet("categoryId", v)}
            filterType={data.type as "INCOME" | "EXPENSE" | ""}
            error={submitted ? errors.categoryId : undefined}
          />
        </InlineRow>

        {/* Tags */}
        <InlineRow label="Tags">
          <TagPicker tags={tags} value={tagIds} onChange={onTagsChange} />
        </InlineRow>

        {/* Frequency */}
        <InlineRow label="Frequency" error={errors.frequency}>
          <InputGroup className={cn(submitted && errors.frequency && "border-destructive")}>
            <InputGroupAddon>
              <Repeat2 className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <Select value={data.frequency} onValueChange={v => onSet("frequency", v)}>
              <SelectTrigger className="w-full h-9 text-sm border-0 rounded-l-none">
                <SelectValue placeholder="Select frequency" />
              </SelectTrigger>
              <SelectContent>
                {FREQUENCY_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value} className="text-sm">
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </InputGroup>
        </InlineRow>

        {/* Custom interval */}
        {data.frequency === "CUSTOM" && (
          <InlineRow label="Every how many days?" error={errors.customDays}>
            <InputGroup className={cn(submitted && errors.customDays && "border-destructive")}>
              <InputGroupAddon>
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                type="number"
                min="1"
                placeholder="e.g. 10"
                value={data.customDays}
                onChange={e => onSet("customDays", e.target.value)}
              />
            </InputGroup>
          </InlineRow>
        )}

        {/* Start date */}
        <InlineRow label="Start date" error={errors.startDate}>
          <Popover>
            <InputGroup className={cn(submitted && errors.startDate && "border-destructive")}>
              <InputGroupAddon>
                <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="input-group-control"
                  className={cn(
                    "flex h-9 w-full items-center px-3 text-left text-sm outline-none",
                    !startDate && "text-muted-foreground"
                  )}
                >
                  {startDate ? format(startDate, "MMM d, yyyy") : "Pick a date"}
                </button>
              </PopoverTrigger>
            </InputGroup>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={d => onSet("startDate", d ? format(d, "yyyy-MM-dd") : "")}
                defaultMonth={startDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </InlineRow>

        {/* Last paid (read-only, edit mode only) */}
        {mode === "edit" && meta && (
          <InlineRow label="Last paid">
            <InputGroup className="bg-muted/30">
              <InputGroupAddon>
                <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <div className="flex h-9 w-full items-center px-3 text-sm text-muted-foreground">
                {meta.lastRunAt ? formatDate(meta.lastRunAt) : "Never"}
              </div>
            </InputGroup>
          </InlineRow>
        )}

        {/* Next due (read-only, edit mode only — derived from frequency/start, not directly editable) */}
        {mode === "edit" && meta && (
          <InlineRow label="Next due">
            <InputGroup className="bg-muted/30">
              <InputGroupAddon>
                <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <div className="flex h-9 w-full items-center px-3 text-sm text-muted-foreground">
                {formatDate(meta.nextDueAt)}
              </div>
            </InputGroup>
          </InlineRow>
        )}

        {/* Ends */}
        <InlineRow label="Ends">
          <Tabs value={endType} onValueChange={v => setEndType(v as EndType)}>
            <TabsList className="w-full">
              <TabsTrigger value="never"   className="flex-1 text-xs">Never</TabsTrigger>
              <TabsTrigger value="on_date" className="flex-1 text-xs">On date</TabsTrigger>
              <TabsTrigger value="after_n" className="flex-1 text-xs">After N</TabsTrigger>
            </TabsList>
          </Tabs>
        </InlineRow>

        {endType === "on_date" && (
          <InlineRow label="End date">
            <Popover>
              <InputGroup>
                <InputGroupAddon>
                  <CalendarCheck className="h-3.5 w-3.5 text-muted-foreground" />
                </InputGroupAddon>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    data-slot="input-group-control"
                    className={cn(
                      "flex h-9 w-full items-center px-3 text-left text-sm outline-none",
                      !endDate && "text-muted-foreground"
                    )}
                  >
                    {endDate ? format(endDate, "MMM d, yyyy") : "Pick an end date"}
                  </button>
                </PopoverTrigger>
              </InputGroup>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={d => onSet("endDate", d ? format(d, "yyyy-MM-dd") : "")}
                  disabled={d => startDate ? d <= startDate : false}
                  defaultMonth={endDate ?? startDate}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </InlineRow>
        )}

        {endType === "after_n" && (
          <InlineRow label="Occurrences" error={errors.maxOccurrences}>
            <InputGroup className={cn(submitted && errors.maxOccurrences && "border-destructive")}>
              <InputGroupAddon>
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <InputGroupInput
                type="number"
                min="1"
                placeholder="e.g. 12"
                value={data.maxOccurrences}
                onChange={e => onSet("maxOccurrences", e.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <span className="text-xs text-muted-foreground pr-1">times</span>
              </InputGroupAddon>
            </InputGroup>
          </InlineRow>
        )}

        {/* Times run (read-only, edit mode only) */}
        {mode === "edit" && meta && meta.occurrenceCount != null && (
          <InlineRow label="Times run">
            <InputGroup className="bg-muted/30">
              <InputGroupAddon>
                <Hash className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <div className="flex h-9 w-full items-center px-3 text-sm text-muted-foreground">
                {meta.occurrenceCount}
              </div>
            </InputGroup>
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
    </div>
  )
}