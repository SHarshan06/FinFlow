"use client"

import {
  CalendarIcon,
  ChevronDown, LayoutIcon, Search, SlidersHorizontal, X,
} from "lucide-react"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import type { Table } from "@tanstack/react-table"

import { Button } from "@/src/components/ui/button"
import { Calendar } from "@/src/components/ui/calendar"
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { Input } from "@/src/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs"
import { cn } from "@/src/lib/utils"
import type { DisplayRow } from "@/src/utils/transactions"
import type { Category } from "@/src/types/categories"

export type TabType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"

const TABS: { value: TabType; label: string }[] = [
  { value: "ALL",      label: "All" },
  { value: "INCOME",   label: "Money in" },
  { value: "EXPENSE",  label: "Money out" },
  { value: "TRANSFER", label: "Transfer" },
]

const COLUMN_LABELS: Record<string, string> = {
  toWallet:       "To wallet",
  originalAmount: "Original amount",
  transferFee:    "Transfer fee",
  finalAmount:    "Final amount",
}

function FilterPill({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs px-2 py-1 font-medium">
      {label}
      <button
        onClick={onRemove}
        className="ml-0.5 hover:text-primary/60 transition-colors"
        aria-label={`Remove ${label} filter`}
      >
        <X className="size-3" />
      </button>
    </span>
  )
}

export interface FilterToolbarProps {
  table:             Table<DisplayRow>
  activeTab:         TabType
  onTabChange:       (tab: TabType) => void
  counts:            Record<TabType, number>
  globalFilter:      string
  onGlobalFilter:    (v: string) => void
  dateRange:         DateRange | undefined
  onDateRange:       (v: DateRange | undefined) => void
  selectedParentCat: string
  onParentCategory:  (v: string) => void
  selectedSubCat:    string
  onSubCategory:     (v: string) => void
  usedCategories:    Category[]
  amountMin:         string
  onAmountMin:       (v: string) => void
  amountMax:         string
  onAmountMax:       (v: string) => void
  selectedWalletId:  string
  onWallet:          (v: string) => void
  usedWallets:       { id: string; name: string }[]   // ← renamed: only wallets in data
  onClearAll:        () => void
}

export function FilterToolbar({
  table, activeTab, onTabChange, counts,
  globalFilter, onGlobalFilter,
  dateRange, onDateRange,
  selectedParentCat, onParentCategory, selectedSubCat, onSubCategory,
  usedCategories,
  amountMin, onAmountMin, amountMax, onAmountMax,
  selectedWalletId, onWallet, usedWallets,
  onClearAll,
}: FilterToolbarProps) {

  const usedParents    = usedCategories.filter(c => c.parentId === null)
  const selectedParent = usedParents.find(c => c.id === selectedParentCat)
  const usedSubCats    = selectedParentCat !== "ALL"
    ? usedCategories.filter(c => c.parentId === selectedParentCat)
    : []

  const activeFilters: { label: string; clear: () => void }[] = []

  if (selectedParent) {
    const sub = selectedSubCat && selectedSubCat !== "none"
      ? usedCategories.find(c => c.id === selectedSubCat)?.name
      : null
    activeFilters.push({
      label: sub ? `${selectedParent.name} › ${sub}` : selectedParent.name,
      clear: () => { onParentCategory("ALL"); onSubCategory("") },
    })
  }

  if (selectedWalletId !== "ALL") {
    activeFilters.push({
      label: usedWallets.find(w => w.id === selectedWalletId)?.name ?? selectedWalletId,
      clear: () => onWallet("ALL"),
    })
  }

  if (dateRange?.from) {
    activeFilters.push({
      label: dateRange.to && dateRange.to !== dateRange.from
        ? `${format(dateRange.from, "d MMM")} – ${format(dateRange.to, "d MMM yy")}`
        : format(dateRange.from, "d MMM yy"),
      clear: () => onDateRange(undefined),
    })
  }

  if (amountMin) activeFilters.push({ label: `Min: ${amountMin}`, clear: () => onAmountMin("") })
  if (amountMax) activeFilters.push({ label: `Max: ${amountMax}`, clear: () => onAmountMax("") })

  const popoverFilterCount = [
    selectedParentCat !== "ALL",
    selectedWalletId !== "ALL",
    !!dateRange?.from,
    !!amountMin,
    !!amountMax,
  ].filter(Boolean).length

  return (
    <div className="flex flex-col gap-3 bg-accent border-b py-3 px-4">
      {/* Row 1: tabs + controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={activeTab} onValueChange={v => onTabChange(v as TabType)}>
          <TabsList className="p-0 bg-transparent">
            {TABS.map(tab => (
              <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 border-none">
                {tab.label}
                <span className={cn(
                  "ml-1 text-[10px] font-semibold tabular-nums rounded-full px-1.5 py-0.5 bg-sidebar-foreground text-sidebar",
                  activeTab === tab.value && "bg-primary-foreground text-primary",
                )}>
                  {counts[tab.value]}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex items-center gap-2">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search…"
              value={globalFilter}
              onChange={e => onGlobalFilter(e.target.value)}
              className="pl-8 h-8 w-44 lg:w-52 text-sm"
            />
            {globalFilter && (
              <button
                onClick={() => onGlobalFilter("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          {/* Filters popover */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "h-8 gap-1.5",
                  popoverFilterCount > 0 && "border-primary/40 text-primary bg-primary/5"
                )}
              >
                <SlidersHorizontal className="size-3.5" />
                <span className="text-sm">Filters</span>
                {popoverFilterCount > 0 && (
                  <span className="flex size-4 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground font-bold leading-none">
                    {popoverFilterCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-70 p-0" align="end">
              <div className="divide-y divide-border">

                {/* Category */}
                <div className="p-3 space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Category</p>
                  <Select value={selectedParentCat} onValueChange={v => { onParentCategory(v); onSubCategory("") }}>
                    <SelectTrigger className="h-8 text-sm w-full">
                      <SelectValue placeholder="All categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All categories</SelectItem>
                      {usedParents.map(c => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {usedSubCats.length > 0 && (
                    <Select value={selectedSubCat} onValueChange={onSubCategory}>
                      <SelectTrigger className="h-8 text-sm w-full">
                        <SelectValue placeholder="All subcategories" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">All subcategories</SelectItem>
                        {usedSubCats.map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                {/* Wallet */}
                <div className="p-3 space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Wallet</p>
                  <Select value={selectedWalletId} onValueChange={onWallet}>
                    <SelectTrigger className="h-8 text-sm w-full">
                      <SelectValue placeholder="All wallets" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All wallets</SelectItem>
                      {usedWallets.map(w => (
                        <SelectItem key={w.id} value={w.id}>{w.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                {/* Date */}
                <div className="p-3 space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Date range</p>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className={cn(
                          "w-full justify-start gap-2 font-normal h-8 text-sm",
                          !dateRange?.from && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="size-3.5 shrink-0" />
                        {dateRange?.from ? (
                          dateRange.to && dateRange.to !== dateRange.from
                            ? `${format(dateRange.from, "LLL d, y")} – ${format(dateRange.to, "LLL d, y")}`
                            : format(dateRange.from, "LLL d, y")
                        ) : (
                          "Pick a date range"
                        )}
                        {dateRange?.from && (
                          <span
                            role="button"
                            aria-label="Clear date"
                            onClick={e => { e.stopPropagation(); onDateRange(undefined) }}
                            className="ml-auto text-muted-foreground hover:text-foreground transition-colors"
                          >
                            <X className="size-3" />
                          </span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="end">
                      <Calendar
                        mode="range"
                        defaultMonth={dateRange?.from}
                        selected={dateRange}
                        onSelect={onDateRange}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Amount */}
                <div className="p-3 space-y-1.5">
                  <p className="text-xs font-medium text-muted-foreground">Amount range</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      placeholder="Min"
                      value={amountMin}
                      onChange={e => onAmountMin(e.target.value)}
                      className="h-8 text-sm w-full"
                    />
                    <span className="text-muted-foreground text-sm shrink-0">–</span>
                    <Input
                      type="number"
                      placeholder="Max"
                      value={amountMax}
                      onChange={e => onAmountMax(e.target.value)}
                      className="h-8 text-sm w-full"
                    />
                  </div>
                </div>

                {/* Clear all */}
                {popoverFilterCount > 0 && (
                  <div className="p-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full h-8 text-xs text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        onParentCategory("ALL")
                        onSubCategory("")
                        onWallet("ALL")
                        onDateRange(undefined)
                        onAmountMin("")
                        onAmountMax("")
                      }}
                    >
                      Clear all filters
                    </Button>
                  </div>
                )}
              </div>
            </PopoverContent>
          </Popover>

          {/* Columns */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1.5">
                <LayoutIcon className="size-3.5" />
                <span className="text-sm">Columns</span>
                <ChevronDown className="size-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuLabel className="text-xs text-muted-foreground">Toggle columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table.getAllColumns()
                .filter(col => typeof col.accessorFn !== "undefined" && col.getCanHide())
                .map(col => (
                  <DropdownMenuCheckboxItem
                    key={col.id}
                    className="text-sm capitalize"
                    checked={col.getIsVisible()}
                    onCheckedChange={v => col.toggleVisibility(!!v)}
                  >
                    {COLUMN_LABELS[col.id] ?? col.id}
                  </DropdownMenuCheckboxItem>
                ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Row 2: active filter pills */}
      {activeFilters.length > 0 && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-muted-foreground">Active filters:</span>
          {activeFilters.map((f, i) => <FilterPill key={i} label={f.label} onRemove={f.clear} />)}
          <button onClick={onClearAll} className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors ml-1">
            Clear all
          </button>
        </div>
      )}
    </div>
  )
}