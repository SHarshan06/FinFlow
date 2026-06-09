"use client"

import type { Table } from "@tanstack/react-table"
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Label } from "@/src/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/src/components/ui/select"
import type { DisplayRow } from "@/src/utils/transactions"

interface TablePaginationProps {
  table: Table<DisplayRow>
}

export function TablePagination({ table }: TablePaginationProps) {
  const { pageIndex, pageSize } = table.getState().pagination
  const total  = table.getFilteredRowModel().rows.length
  const from   = pageIndex * pageSize + 1
  const to     = Math.min((pageIndex + 1) * pageSize, total)

  return (
    <div className="flex flex-col gap-3 bg-sidebar border-t py-2 px-3">
      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-muted-foreground hidden lg:block">
          Showing{" "}
          <span className="font-medium text-foreground">{from}–{to}</span>
          {" "}of{" "}
          <span className="font-medium text-foreground">{total}</span>
          {" "}transactions
        </p>

        <div className="flex w-full items-center gap-4 lg:w-fit">
          {/* Rows per page */}
          <div className="hidden items-center gap-2 lg:flex">
            <Label htmlFor="rows-per-page" className="text-xs text-muted-foreground whitespace-nowrap">
              Rows per page
            </Label>
            <Select
              value={`${pageSize}`}
              onValueChange={v => table.setPageSize(Number(v))}
            >
              <SelectTrigger size="sm" className="w-16 h-7 text-xs" id="rows-per-page">
                <SelectValue />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 50, 100, 200].map(n => (
                  <SelectItem key={n} value={`${n}`} className="text-xs">{n}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Page indicator */}
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            Page{" "}
            <span className="font-medium text-foreground">{pageIndex + 1}</span>
            {" "}/ {table.getPageCount()}
          </span>

          {/* Nav buttons */}
          <div className="ml-auto flex items-center gap-1 lg:ml-0">
            <Button
              variant="outline"
              className="hidden size-7 lg:flex p-0"
              onClick={() => table.setPageIndex(0)}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronsLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              className="size-7 p-0"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              className="size-7 p-0"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              className="hidden size-7 lg:flex p-0"
              onClick={() => table.setPageIndex(table.getPageCount() - 1)}
              disabled={!table.getCanNextPage()}
            >
              <ChevronsRight className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}