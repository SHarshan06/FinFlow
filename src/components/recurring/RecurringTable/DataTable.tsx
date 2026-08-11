// src/components/recurring/RecurringDataTable.tsx
"use client"

import * as React from "react"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Loader2, Repeat2 } from "lucide-react"
import { TableBody, TableCell, TableRow } from "@/src/components/ui/table"
import { ScrollArea, ScrollBar } from "@/src/components/ui/scroll-area"
import { cn } from "@/src/lib/utils"
import type { SerializedRecurring } from "@/src/types/recurring"
import { recurringTableColumns } from "./TableColumns"
import {
  RecurringFilterToolbar,
  type RecurringTab,
  type RecurringTypeFilter,
} from "./FilterToolbar"

interface RecurringDataTableProps {
  recurrings: SerializedRecurring[]
  loading?:   boolean
  onRowClick: (r: SerializedRecurring) => void
  onEdit:     (r: SerializedRecurring) => void
  onPause:    (r: SerializedRecurring) => void
  onResume:   (r: SerializedRecurring) => void
  onDelete:   (r: SerializedRecurring) => void
  onSkip:     (r: SerializedRecurring) => void
}

export function RecurringDataTable({
  recurrings, loading,
  onEdit, onPause, onResume, onDelete, onSkip, onRowClick,
}: RecurringDataTableProps) {
  const [activeTab,    setActiveTab]    = React.useState<RecurringTab>("ALL")
  const [typeFilter,   setTypeFilter]   = React.useState<RecurringTypeFilter>("ALL")
  const [globalFilter, setGlobalFilter] = React.useState("")

  const counts: Record<RecurringTab, number> = React.useMemo(() => ({
    ALL:    recurrings.length,
    ACTIVE: recurrings.filter(r => r.isActive).length,
    PAUSED: recurrings.filter(r => !r.isActive).length,
  }), [recurrings])

  const filtered = React.useMemo(() => {
    let rows = recurrings
    if (activeTab === "ACTIVE") rows = rows.filter(r => r.isActive)
    if (activeTab === "PAUSED") rows = rows.filter(r => !r.isActive)
    if (typeFilter !== "ALL")   rows = rows.filter(r => r.type === typeFilter)

    // default sort: soonest due first, items with no due date pushed to the end
    return [...rows].sort((a, b) => {
      if (!a.nextDueAt && !b.nextDueAt) return 0
      if (!a.nextDueAt) return 1
      if (!b.nextDueAt) return -1
      return new Date(a.nextDueAt).getTime() - new Date(b.nextDueAt).getTime()
    })
  }, [recurrings, activeTab, typeFilter])

  const columns = React.useMemo(
    () => recurringTableColumns({ onEdit, onPause, onResume, onDelete, onSkip }),
    [onEdit, onPause, onResume, onDelete, onSkip]
  )

  const table = useReactTable({
    data:    filtered,
    columns,
    state:   { globalFilter },
    getRowId: row => row.id,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel:      getCoreRowModel(),
    getFilteredRowModel:  getFilteredRowModel(),
    globalFilterFn: (row, _, value) => {
      const r = row.original
      const q = value.toLowerCase()
      return (
        r.name.toLowerCase().includes(q) ||
        (r.category?.name ?? "").toLowerCase().includes(q) ||
        (r.account?.name ?? "").toLowerCase().includes(q)
      )
    },
  })

  const handleClearAll = React.useCallback(() => {
    setTypeFilter("ALL")
    setGlobalFilter("")
  }, [])

  const rows = table.getRowModel().rows

  return (
    <div className="flex flex-col rounded-lg border overflow-hidden">
      <RecurringFilterToolbar
        counts={counts}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        globalFilter={globalFilter}
        onGlobalFilter={setGlobalFilter}
        typeFilter={typeFilter}
        onTypeFilter={setTypeFilter}
        onClearAll={handleClearAll}
      />

      <ScrollArea>
        <table className="w-full">
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground py-12">
                    <Loader2 className="size-5 animate-spin mx-auto text-muted-foreground" />
                  </div>
                </TableCell>
              </TableRow>

            ) : rows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="p-0 border-0">
                  <div className="flex flex-col items-center justify-center gap-2 text-muted-foreground py-12">
                    <Repeat2 className="size-7 opacity-30" />
                    <span className="text-sm">No recurring transactions</span>
                    {(globalFilter || typeFilter !== "ALL") && (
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
              rows.map(row => (
                <TableRow
                  key={row.id}
                  className={cn(
                    "border-b-0 hover:bg-muted/30 transition-colors cursor-pointer",
                    !row.original.isActive && "opacity-60"
                  )}
                  onClick={() => onRowClick(row.original)}
                >
                  {row.getVisibleCells().map(cell => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        "py-2 pl-3",
                        (cell.column.id === "amount" || cell.column.id === "actions") && "pl-0 pr-0",
                      )}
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
  )
}