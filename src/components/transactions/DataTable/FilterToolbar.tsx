"use client"

import {
  CalendarIcon,
  SlidersHorizontal, X, ArrowDownUp, ArrowUpDown, Search,
} from "lucide-react"
import { format } from "date-fns"
import type { DateRange } from "react-day-picker"
import type { Table } from "@tanstack/react-table"

import { Button } from "@/src/components/ui/button"
import { Calendar } from "@/src/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"
import { Input } from "@/src/components/ui/input"
import { cn } from "@/src/lib/utils"
import type { DisplayRow } from "@/src/utils/transactions"
import type { Category } from "@/src/types/categories"
import { TRANSACTION_STATUS_LABELS } from "@/src/constants/transactions"

export type TabType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"
export type SortOrder = "newest" | "oldest"

const TABS: { value: TabType; label: string }[] = [
  { value: "ALL",      label: "All Transactions" },
  { value: "INCOME",   label: "Money in" },
  { value: "EXPENSE",  label: "Money out" },
  { value: "TRANSFER", label: "Transfer" },
]

export interface FilterToolbarProps {
  table:              Table<DisplayRow>
  activeTab:          TabType
  onTabChange:        (tab: TabType) => void
  counts:             Record<TabType, number>
  globalFilter:       string
  onGlobalFilter:     (v: string) => void
  dateRange:          DateRange | undefined
  onDateRange:        (v: DateRange | undefined) => void
  selectedParentCat:  string
  onParentCategory:   (v: string) => void
  selectedSubCat:     string
  onSubCategory:      (v: string) => void
  usedCategories:     Category[]
  amountMin:          string
  onAmountMin:        (v: string) => void
  amountMax:          string
  onAmountMax:        (v: string) => void
  selectedAccountId:  string
  onAccount:          (v: string) => void
  usedAccounts:       { id: string; name: string }[]
  selectedStatus:     string
  onStatus:           (v: string) => void
  sortOrder:          SortOrder
  onSortOrder:        (v: SortOrder) => void
  onClearAll:         () => void
}

export function FilterToolbar({
  activeTab, onTabChange,
  globalFilter, onGlobalFilter,
  dateRange, onDateRange,
  selectedParentCat, onParentCategory, selectedSubCat, onSubCategory,
  usedCategories,
  amountMin, onAmountMin, amountMax, onAmountMax,
  selectedAccountId, onAccount, usedAccounts,
  selectedStatus, onStatus,
  sortOrder, onSortOrder,
  onClearAll,
}: FilterToolbarProps) {

  const usedParents    = usedCategories.filter(c => c.parentId === null)
  const usedSubCats    = selectedParentCat !== "ALL"
    ? usedCategories.filter(c => c.parentId === selectedParentCat)
    : []

  const popoverFilterCount = [
    selectedParentCat !== "ALL",
    selectedAccountId !== "ALL",
    selectedStatus !== "ALL",
    !!dateRange?.from,
    !!amountMin,
    !!amountMax,
  ].filter(Boolean).length

  const anyFilterActive = popoverFilterCount > 0 || !!globalFilter

  function handleClearAll() {
    onParentCategory("ALL"); onSubCategory(""); onAccount("ALL")
    onStatus("ALL"); onDateRange(undefined); onAmountMin(""); onAmountMax("")
    onGlobalFilter("")
    onClearAll()
  }

  return (
    <div className="flex flex-col gap-2 border-b py-2 px-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Select value={activeTab} onValueChange={onTabChange}>
            <SelectTrigger className="data-[size=default]:h-9 w-38 text-sm border-input">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TABS.map(tab => (
                <SelectItem key={tab.value} value={tab.value} className="text-sm">
                  <span>{tab.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search…"
              value={globalFilter}
              onChange={(e) => onGlobalFilter(e.target.value)}
              className="pl-8 h-9 w-44 lg:w-52 text-sm"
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
        </div>

        <div className="flex flex-row items-center gap-2">
          {anyFilterActive && (
            <button
              onClick={handleClearAll}
              className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 transition-colors"
            >
              Clear all
            </button>
          )}

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className={cn(
                  "h-9 gap-1.5 w-fit rounded-lg",
                  popoverFilterCount > 0 && "border-primary/40 text-primary bg-primary/5"
                )}
              >
                <SlidersHorizontal />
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

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Category</p>
                    {selectedParentCat !== "ALL" && (
                      <button
                        onClick={() => { onParentCategory("ALL"); onSubCategory("") }}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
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

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Account</p>
                    {selectedAccountId !== "ALL" && (
                      <button
                        onClick={() => onAccount("ALL")}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <Select value={selectedAccountId} onValueChange={onAccount}>
                    <SelectTrigger className="h-8 text-sm w-full">
                      <SelectValue placeholder="All accounts" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All accounts</SelectItem>
                      {usedAccounts.map(a => (
                        <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Status</p>
                    {selectedStatus !== "ALL" && (
                      <button
                        onClick={() => onStatus("ALL")}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <Select value={selectedStatus} onValueChange={onStatus}>
                    <SelectTrigger className="h-8 text-sm w-full">
                      <SelectValue placeholder="All statuses" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ALL">All statuses</SelectItem>
                      {Object.entries(TRANSACTION_STATUS_LABELS).map(([value, label]) => (
                        <SelectItem key={value} value={value}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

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

                <div className="p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Amount range</p>
                    {(amountMin || amountMax) && (
                      <button
                        onClick={() => { onAmountMin(""); onAmountMax("") }}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Input type="number" placeholder="Min" value={amountMin}
                      onChange={e => onAmountMin(e.target.value)} className="h-8 text-sm w-full" />
                    <span className="text-muted-foreground text-sm shrink-0">–</span>
                    <Input type="number" placeholder="Max" value={amountMax}
                      onChange={e => onAmountMax(e.target.value)} className="h-8 text-sm w-full" />
                  </div>
                </div>

              </div>
            </PopoverContent>
          </Popover>

          <Button variant="outline" size="sm" className="h-9 gap-1.5 w-fit rounded-lg"
            onClick={() => onSortOrder(sortOrder === "newest" ? "oldest" : "newest")}
          >
            {sortOrder === "newest" ? <ArrowDownUp className="size-3.5" /> : <ArrowUpDown className="size-3.5" />}
            <span className="text-sm">{sortOrder === "newest" ? "Newest" : "Oldest"}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}