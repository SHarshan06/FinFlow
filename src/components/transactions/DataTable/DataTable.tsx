// src/components/transactions/DataTable/DataTable.tsx
"use client"

import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Loader2, Search } from "lucide-react"
import { endOfDay, isWithinInterval, startOfDay } from "date-fns"
import type { DateRange } from "react-day-picker"
import * as React from "react"

import { TableBody, TableCell, TableRow } from "@/src/components/ui/table"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { Category } from "@/src/types/categories"
import type { SerializedAccount } from "@/src/types/accounts"

import { buildDisplayRows }        from "@/src/utils/transactions"
import type { DisplayRow }         from "@/src/utils/transactions"
import { TransactionTableColumns } from "./TableColumns"
import { FilterToolbar }           from "./FilterToolbar"
import type { SortOrder }          from "./FilterToolbar"
import { ScrollArea, ScrollBar }   from "../../ui/scroll-area"
import { cn }                      from "@/src/lib/utils"
import { formatCurrency }          from "@/src/constants/accounts"

// ─── Date grouping ────────────────────────────────────────────────────────────

function formatDayHeader(date: Date): string {
  return date.toLocaleDateString("en-SG", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
}

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}

function asDate(d: Date | string): Date {
  return d instanceof Date ? d : new Date(d)
}

// ─── Types ────────────────────────────────────────────────────────────────────

type TabType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"

type VirtualRow =
  | { kind: "header"; label: string; dayKey: string; total: number; colSpan: number }
  | { kind: "data";   row: ReturnType<ReturnType<typeof useReactTable>["getRowModel"]>["rows"][number] }

interface TransactionDataTableProps {
  transactions:      SerializedTransaction[]
  categories:        Category[]
  allAccounts:       SerializedAccount[]
  loading?:          boolean
  onEdit?:           (tx: SerializedTransaction) => void
  globalFilter:      string
  onGlobalFilter:    (v: string) => void
  /** Pre-select this account in the Account filter, e.g. when arriving from an account's "View all" link */
  initialAccountId?: string
}

// ─── Component ────────────────────────────────────────────────────────────────

export const TransactionDataTable = React.forwardRef<HTMLDivElement, TransactionDataTableProps>(
  ({ transactions, categories: allCategories, allAccounts, loading, onEdit, globalFilter, onGlobalFilter, initialAccountId }, ref) => {
    const [activeTab,         setActiveTab]         = React.useState<TabType>("ALL")
    const [dateRange,         setDateRange]         = React.useState<DateRange | undefined>()
    const [selectedParentCat, setSelectedParentCat] = React.useState("ALL")
    const [selectedSubCat,    setSelectedSubCat]    = React.useState("")
    const [selectedAccountId, setSelectedAccountId] = React.useState(initialAccountId ?? "ALL")
    const [selectedStatus,    setSelectedStatus]    = React.useState("ALL")
    const [amountMin,         setAmountMin]         = React.useState("")
    const [amountMax,         setAmountMax]         = React.useState("")
    const [sortOrder,         setSortOrder]         = React.useState<SortOrder>("newest")

    const displayRows = React.useMemo(() => buildDisplayRows(transactions), [transactions])

    const counts = React.useMemo(() => ({
      ALL:      displayRows.length,
      INCOME:   displayRows.filter(r => r.type === "INCOME").length,
      EXPENSE:  displayRows.filter(r => r.type === "EXPENSE").length,
      TRANSFER: displayRows.filter(r => r.type === "TRANSFER").length,
    }), [displayRows])

    const usedAccounts = React.useMemo(() => {
      const seen = new Map<string, string>()
      displayRows.forEach(r => { if (r.account?.id && !seen.has(r.account.id)) seen.set(r.account.id, r.account.name) })
      return allAccounts.filter(a => seen.has(a.id))
    }, [displayRows, allAccounts])

    const usedCategories = React.useMemo(() => {
      const usedIds = new Set(
        displayRows.flatMap(r => r.category ? (r.category.parentId ? [r.category.id, r.category.parentId] : [r.category.id]) : [])
      )
      return allCategories.filter(c => usedIds.has(c.id))
    }, [displayRows, allCategories])

    const filtered = React.useMemo(() => {
      let rows = activeTab === "ALL" ? displayRows : displayRows.filter(r => r.type === activeTab)

      if (selectedParentCat !== "ALL") {
        const subId = selectedSubCat && selectedSubCat !== "none" ? selectedSubCat : null
        rows = subId
          ? rows.filter(r => r.category?.id === subId)
          : rows.filter(r => r.category?.id === selectedParentCat || r.category?.parentId === selectedParentCat)
      }

      if (selectedAccountId !== "ALL") rows = rows.filter(r => r.account?.id === selectedAccountId)
      if (selectedStatus    !== "ALL") rows = rows.filter(r => r.status === selectedStatus)

      if (dateRange?.from) {
        const from = startOfDay(dateRange.from)
        const to   = endOfDay(dateRange.to ?? dateRange.from)
        rows = rows.filter(r => isWithinInterval(asDate(r.date), { start: from, end: to }))
      }

      if (amountMin !== "") {
        const min = parseFloat(amountMin)
        if (!isNaN(min)) rows = rows.filter(r => r.amount >= min)
      }
      if (amountMax !== "") {
        const max = parseFloat(amountMax)
        if (!isNaN(max)) rows = rows.filter(r => r.amount <= max)
      }

      return rows
    }, [displayRows, activeTab, selectedParentCat, selectedSubCat, selectedAccountId, selectedStatus, dateRange, amountMin, amountMax])

    const columns = React.useMemo(() => TransactionTableColumns({
      onEdit: onEdit ? (row: DisplayRow) => { const tx = transactions.find(t => t.id === row.id); if (tx) onEdit(tx) } : undefined,
    }), [onEdit, transactions])

    const table = useReactTable({
      data:     filtered,
      columns,
      state:    { globalFilter },
      getRowId: row => row.id,
      onGlobalFilterChange: onGlobalFilter,
      getCoreRowModel:      getCoreRowModel(),
      getFilteredRowModel:  getFilteredRowModel(),
    })

    const tableRows = table.getRowModel().rows

    const virtualRows = React.useMemo((): VirtualRow[] => {
      const sorted = [...tableRows].sort((a, b) => {
        const diff = asDate(a.original.date).getTime() - asDate(b.original.date).getTime()
        return sortOrder === "newest" ? -diff : diff
      })

      const dailyTotals = new Map<string, number>()
      for (const row of sorted) {
        const key   = getDayKey(asDate(row.original.date))
        const delta = row.original.type === "INCOME" ? row.original.amount : row.original.type === "EXPENSE" ? -row.original.amount : 0
        dailyTotals.set(key, (dailyTotals.get(key) ?? 0) + delta)
      }

      const result: VirtualRow[] = []
      let lastKey: string | null = null
      for (const row of sorted) {
        const date = asDate(row.original.date)
        const key  = getDayKey(date)
        if (key !== lastKey) {
          result.push({ kind: "header", label: formatDayHeader(date), dayKey: key, total: dailyTotals.get(key) ?? 0, colSpan: columns.length })
          lastKey = key
        }
        result.push({ kind: "data", row })
      }
      return result
    }, [tableRows, columns.length, sortOrder])

    const handleClearAll = React.useCallback(() => {
      setDateRange(undefined)
      setSelectedParentCat("ALL")
      setSelectedSubCat("")
      setSelectedAccountId("ALL")
      setSelectedStatus("ALL")
      setAmountMin("")
      setAmountMax("")
      onGlobalFilter("")
    }, [onGlobalFilter])

    const hasActiveFilters =
      !!globalFilter || !!dateRange?.from || selectedParentCat !== "ALL" ||
      selectedAccountId !== "ALL" || selectedStatus !== "ALL" || !!amountMin || !!amountMax

    const scrollHeight = "h-[calc(100vh-92px)]"

    return (
      <div ref={ref} className="flex flex-col gap-2">
        <div className="overflow-hidden rounded-t-lg border-t border-l border-r">
          <FilterToolbar
            table={table}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            counts={counts}
            globalFilter={globalFilter}
            onGlobalFilter={onGlobalFilter}
            dateRange={dateRange}
            onDateRange={setDateRange}
            selectedParentCat={selectedParentCat}
            onParentCategory={setSelectedParentCat}
            selectedSubCat={selectedSubCat}
            onSubCategory={setSelectedSubCat}
            usedCategories={usedCategories}
            selectedAccountId={selectedAccountId}
            onAccount={setSelectedAccountId}
            usedAccounts={usedAccounts}
            amountMin={amountMin}
            onAmountMin={setAmountMin}
            amountMax={amountMax}
            onAmountMax={setAmountMax}
            selectedStatus={selectedStatus}
            onStatus={setSelectedStatus}
            sortOrder={sortOrder}
            onSortOrder={setSortOrder}
            onClearAll={handleClearAll}
          />

          <ScrollArea className={scrollHeight}>
            <table className="w-full">
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={columns.length} className={cn("text-center", scrollHeight)}>
                      <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ) : virtualRows.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={columns.length} className="p-0 border-0">
                      <div className={cn("flex flex-col items-center justify-center gap-2 text-muted-foreground", scrollHeight)}>
                        <Search className="size-8 opacity-30" />
                        <span className="text-sm">No transactions found</span>
                        {hasActiveFilters && (
                          <button className="text-xs underline underline-offset-2 hover:text-foreground transition-colors" onClick={handleClearAll}>
                            Clear all filters
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  virtualRows.map(vr => vr.kind === "header" ? (
                    <TableRow key={`group-${vr.dayKey}`} className="hover:bg-transparent border-t border-border/60 first:border-t-0">
                      <TableCell colSpan={vr.colSpan} className="px-3 py-1 bg-muted/30">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-muted-foreground">{vr.label}</span>
                          <span className="text-sm font-semibold font-mono">
                            {vr.total > 0 ? "+" : ""}{formatCurrency(vr.total)}
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    <TableRow key={vr.row.id} className="group/row border-b-0 transition-colors hover:bg-muted/30">
                      {vr.row.getVisibleCells().map(cell => (
                        <TableCell
                          key={cell.id}
                          className={cn("py-2 pl-3", (cell.column.id === "amount" || cell.column.id === "chevron") && "pl-0 pr-0")}
                          style={{ width: cell.column.getSize() }}
                        >
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </table>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </div>
      </div>
    )
  }
)