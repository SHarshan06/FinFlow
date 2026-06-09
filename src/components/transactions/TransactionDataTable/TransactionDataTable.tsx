"use client"

import * as React from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
} from "@tanstack/react-table"
import { Loader2, Search } from "lucide-react"
import {
  endOfDay, isWithinInterval, startOfDay,
  isToday, isYesterday, isThisMonth, isThisYear,
  startOfWeek, subWeeks,
} from "date-fns"
import type { DateRange } from "react-day-picker"

import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/src/components/ui/table"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { Category } from "@/src/types/categories"

import { buildDisplayRows }        from "@/src/utils/transactions"
import type { DisplayRow }         from "@/src/utils/transactions"
import { TransactionTableColumns } from "./TransactionTableColumns"
import { FilterToolbar }           from "./TransactionFilterToolbar"
import { TablePagination }         from "./TransactionTablePagination"
import { ScrollArea, ScrollBar } from "../../ui/scroll-area"

// ─── Date grouping ────────────────────────────────────────────────────────────

type DateGroup =
  | "Today"
  | "Yesterday"
  | "Earlier this week"
  | "Last week"
  | "Earlier this month"
  | "Earlier this year"
  | "A long time ago"

function getDateGroup(date: Date): DateGroup {
  if (isToday(date))     return "Today"
  if (isYesterday(date)) return "Yesterday"

  const thisWeekStart = startOfWeek(new Date(), { weekStartsOn: 1 })
  if (date >= thisWeekStart) return "Earlier this week"

  const lastWeekStart = subWeeks(thisWeekStart, 1)
  if (date >= lastWeekStart) return "Last week"

  if (isThisMonth(date)) return "Earlier this month"
  if (isThisYear(date))  return "Earlier this year"

  return "A long time ago"
}


// ─── Types ────────────────────────────────────────────────────────────────────

type TabType = "ALL" | "INCOME" | "EXPENSE" | "TRANSFER"

type VirtualRow =
  | { kind: "header"; group: DateGroup; colSpan: number }
  | { kind: "data";   row: ReturnType<ReturnType<typeof useReactTable>["getRowModel"]>["rows"][number] }

interface TransactionDataTableProps {
  transactions:  SerializedTransaction[]
  categories:    Category[]          // was allCategories
  allWallets:    { id: string; name: string }[]
  loading?:      boolean
  onDelete?:     (id: string) => void
  onEdit?:       (tx: SerializedTransaction) => void
}
// ─── Component ────────────────────────────────────────────────────────────────

export function TransactionDataTable({
  transactions,
  categories: allCategories,
  allWallets,
  loading,
  onDelete,
  onEdit,
}: TransactionDataTableProps) {
  // ── State ─────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab]               = React.useState<TabType>("ALL")
  const [globalFilter, setGlobalFilter]         = React.useState("")
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({
    toWallet:       false,
    originalAmount: false,
    finalAmount:    false,
    transferFee:    false,
    note:           false,
  })
  const [columnFilters, setColumnFilters]       = React.useState<ColumnFiltersState>([])
  const [sorting, setSorting]                   = React.useState<SortingState>([])
  const [pagination, setPagination]             = React.useState({ pageIndex: 0, pageSize: 10 })
  const [dateRange, setDateRange]               = React.useState<DateRange | undefined>()
  const [selectedParentCat, setSelectedParentCat] = React.useState("ALL")
  const [selectedSubCat, setSelectedSubCat]       = React.useState("")
  const [selectedWalletId, setSelectedWalletId]   = React.useState("ALL")
  const [amountMin, setAmountMin]               = React.useState("")
  const [amountMax, setAmountMax]               = React.useState("")

  // ── Derived data ──────────────────────────────────────────────────────────
  const displayRows = React.useMemo(() => buildDisplayRows(transactions), [transactions])

  const counts = React.useMemo(() => ({
    ALL:      displayRows.length,
    INCOME:   displayRows.filter(r => r.type === "INCOME").length,
    EXPENSE:  displayRows.filter(r => r.type === "EXPENSE").length,
    TRANSFER: displayRows.filter(r => r.type === "TRANSFER").length,
  }), [displayRows])

  const usedWallets = React.useMemo(() => {
    const seen = new Map<string, string>()
    displayRows.forEach(r => {
      if (r.wallet?.id && !seen.has(r.wallet.id)) {
        seen.set(r.wallet.id, r.wallet.name)
      }
    })
    // Return only wallets that appear in rows, preserving original name from allWallets
    return allWallets.filter(w => seen.has(w.id))
  }, [displayRows, allWallets])

  // Only expose categories that actually appear in the transaction data
  const usedCategories = React.useMemo(() => {
    const usedIds = new Set(
      displayRows.flatMap(r => {
        if (!r.category) return []
        // if it's a subcategory, collect both the sub and its parent
        return r.category.parentId
          ? [r.category.id, r.category.parentId]
          : [r.category.id]
      })
    )
    return allCategories.filter(c => usedIds.has(c.id))
  }, [displayRows, allCategories])

  // filtered — use r.category.id / r.category.parentId, r.wallet.id
  const filtered = React.useMemo(() => {
    let rows = activeTab === "ALL" ? displayRows : displayRows.filter(r => r.type === activeTab)

    if (selectedParentCat !== "ALL") {
      const subId = selectedSubCat && selectedSubCat !== "none" ? selectedSubCat : null
      if (subId) {
        rows = rows.filter(r => r.category?.id === subId)
      } else {
        rows = rows.filter(r =>
          r.category?.id === selectedParentCat ||          // tx categorised at parent level
          r.category?.parentId === selectedParentCat       // tx categorised at child level
        )
      }
    }

    if (selectedWalletId !== "ALL") {
      rows = rows.filter(r => r.wallet?.id === selectedWalletId)
    }

    if (dateRange?.from) {
      const from = startOfDay(dateRange.from)
      const to   = endOfDay(dateRange.to ?? dateRange.from)
      rows = rows.filter(r => {
        const d = r.date instanceof Date ? r.date : new Date(r.date)
        return isWithinInterval(d, { start: from, end: to })
      })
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
  }, [
    displayRows, activeTab,
    selectedParentCat, selectedSubCat,
    selectedWalletId,
    dateRange, amountMin, amountMax,
  ])

  const columns = TransactionTableColumns({
    onDelete,
    onEdit: onEdit
      ? (row: DisplayRow) => {
          const tx = transactions.find(t => t.id === row.id)
          if (tx) onEdit(tx)
        }
      : undefined,
  })
  
  // ── Table instance ────────────────────────────────────────────────────────
  const table = useReactTable({
    data:     filtered,
    columns,
    state:    { sorting, columnVisibility, columnFilters, pagination, globalFilter },
    getRowId: row => row.id,
    onSortingChange:          setSorting,
    onColumnFiltersChange:    setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange:       setPagination,
    onGlobalFilterChange:     setGlobalFilter,
    getCoreRowModel:          getCoreRowModel(),
    getFilteredRowModel:      getFilteredRowModel(),
    getPaginationRowModel:    getPaginationRowModel(),
    getSortedRowModel:        getSortedRowModel(),
  })

  // ── Build virtual rows with group headers ─────────────────────────────────
  const virtualRows = React.useMemo((): VirtualRow[] => {
    const tableRows = table.getRowModel().rows
    const colSpan   = columns.length
    const result: VirtualRow[] = []
    let lastGroup: DateGroup | null = null

    for (const row of tableRows) {
      const rawDate = row.original.date
      const date    = rawDate instanceof Date ? rawDate : new Date(rawDate)
      const group   = getDateGroup(date)

      if (group !== lastGroup) {
        result.push({ kind: "header", group, colSpan })
        lastGroup = group
      }

      result.push({ kind: "data", row })
    }

    return result
  }, [table.getRowModel().rows, columns.length])

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleClearAll = React.useCallback(() => {
    setDateRange(undefined)
    setSelectedParentCat("ALL")
    setSelectedSubCat("")
    setSelectedWalletId("ALL")
    setAmountMin("")
    setAmountMax("")
    setGlobalFilter("")
  }, [])

  const handleTabChange = React.useCallback((tab: TabType) => {
    setActiveTab(tab)
    setPagination(p => ({ ...p, pageIndex: 0 }))
  }, [])

  const hasActiveFilters =
    !!globalFilter ||
    !!dateRange?.from ||
    selectedParentCat !== "ALL" ||
    selectedWalletId !== "ALL" ||
    !!amountMin ||
    !!amountMax

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-lg border">
        <FilterToolbar
          table={table}
          activeTab={activeTab}
          onTabChange={handleTabChange}
          counts={counts}
          globalFilter={globalFilter}
          onGlobalFilter={setGlobalFilter}
          dateRange={dateRange}
          onDateRange={setDateRange}
          selectedParentCat={selectedParentCat}
          onParentCategory={setSelectedParentCat}
          selectedSubCat={selectedSubCat}
          onSubCategory={setSelectedSubCat}
          usedCategories={usedCategories}
          selectedWalletId={selectedWalletId}
          onWallet={setSelectedWalletId}
          usedWallets={usedWallets}
          amountMin={amountMin}
          onAmountMin={setAmountMin}
          amountMax={amountMax}
          onAmountMax={setAmountMax}
          onClearAll={handleClearAll}
        />
        
        <ScrollArea className="h-[calc(100vh-180px)]">
          <table className="w-[100%]">
            <TableHeader className="sticky top-0 z-10 bg-sidebar">
              {table.getHeaderGroups().map(hg => (
                <TableRow key={hg.id} className="bg-sidebar">
                  {hg.headers.map(header => (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className="h-10 text-xs font-semibold tracking-wide text-muted-foreground pl-4"
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>

            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-32 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>

              ) : virtualRows.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="h-32 text-center">
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <Search className="size-8 opacity-30" />
                      <span className="text-sm">No transactions found</span>
                      {hasActiveFilters && (
                        <button
                          className="text-xs underline underline-offset-2 hover:text-foreground transition-colors"
                          onClick={handleClearAll}
                        >
                          Clear all filters
                        </button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>

              ) : (
                virtualRows.map(vr => {
                  if (vr.kind === "header") {
                    return (
                      <TableRow key={`group-${vr.group}`}>
                        <TableCell colSpan={vr.colSpan} className="px-4 py-1 bg-popover">
                          <span className="text-xs font-semibold text-muted-foreground">
                            {vr.group}
                          </span>
                        </TableCell>
                      </TableRow>
                    )
                  }

                  return (
                    <TableRow
                      key={vr.row.id}
                      className="group/row border-b border-border/50 transition-colors hover:bg-muted/30"
                    >
                      {vr.row.getVisibleCells().map(cell => (
                        <TableCell key={cell.id} className="py-2 pl-4">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </table>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
        <TablePagination table={table} />
      </div>
    </div>
  )
}