import * as React from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/wallets"
import { TransactionCell, CategoryBadge, WalletCell } from "./TransactionCellRenderers"

import type { DisplayRow } from "@/src/utils/transactions"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../ui/dropdown-menu"

interface TransactionTableColumnsOptions {
  onDelete?: (id: string) => void
  onEdit?:   (tx: DisplayRow) => void
}

export function TransactionTableColumns({ onDelete, onEdit }: TransactionTableColumnsOptions): ColumnDef<DisplayRow>[] {
  return React.useMemo<ColumnDef<DisplayRow>[]>(() => [
    // ── Visible by default ──────────────────────────────────────────────────
    {
      id:          "transaction",
      accessorKey: "name",
      header:      "Transactions",
      cell:        ({ row }) => <TransactionCell row={row.original} />,
      enableHiding: false,
    },
    {
      accessorKey: "date",
      header: ({ column }) => (
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 h-8 gap-1 font-medium"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        >
          Date
          <ArrowUpDown className="size-3 opacity-50" />
        </Button>
      ),
      cell: ({ row }) => {
        const d    = row.original.date
        const date = d instanceof Date ? d : new Date(d)
        return (
          <div className="flex flex-col">
            <span className="text-sm tabular-nums">
              {date.toLocaleDateString("en-SG", { day: "2-digit", month: "short", year: "numeric" })}
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: "category",
      header:      "Category",
      cell:        ({ row }) => <CategoryBadge category={row.original.category} />,
    },
    {
      accessorKey: "wallet",
      header:      "Wallet",
      cell:        ({ row }) => <WalletCell wallet={row.original.wallet} />,
    },
    {
      accessorKey: "amount",
      header:      "Amount",
      cell: ({ row }) => {
        const sign = row.original.type === "INCOME"  ? "+"
                   : row.original.type === "EXPENSE" ? "-" : ""
        return (
          <div className={cn(
            "font-semibold text-sm tabular-nums",
            row.original.type === "INCOME"   && "text-green-400",
            row.original.type === "EXPENSE"  && "text-red-400",
            row.original.type === "TRANSFER" && "text-indigo-400",
          )}>
            {sign}{formatCurrency(row.original.amount)}
          </div>
        )
      },
    },

    // ── Hidden by default ───────────────────────────────────────────────────
    {
      accessorKey: "toWallet",
      header:      "To Wallet",
      cell:        ({ row }) => <WalletCell wallet={row.original.toWallet} />,
    },
    {
      accessorKey: "originalAmount",
      header:      "Original Amount",
      cell: ({ row }) => row.original.originalAmount != null
        ? <span className="text-sm tabular-nums">{formatCurrency(row.original.originalAmount)}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "transferFee",
      header:      "Transfer Fee",
      cell: ({ row }) => row.original.transferFee
        ? <span className="text-sm text-muted-foreground tabular-nums">{formatCurrency(row.original.transferFee)}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      accessorKey: "finalAmount",
      header:      "Final Amount",
      cell: ({ row }) => row.original.finalAmount != null
        ? <span className="text-sm tabular-nums">{formatCurrency(row.original.finalAmount)}</span>
        : <span className="text-muted-foreground text-xs">—</span>,
    },

    // ── Actions ─────────────────────────────────────────────────────────────
    {
      id: "actions",
      header: () => (
        <div className="flex justify-center">
          Actions
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex justify-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-xs"
                className="text-muted-foreground hover:text-foreground"
              >
                <MoreHorizontal className="size-4" />
                <span className="sr-only">Actions</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onEdit?.(row.original)}>
                <Pencil className="size-3.5" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onDelete?.(row.original.id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-3.5" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [onDelete, onEdit])
}