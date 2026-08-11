"use client"

import * as React from "react"
import * as LucideIcons from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import { ChevronRight, BlendIcon } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Badge } from "@/src/components/ui/badge"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import { AccountIcon } from "@/src/components/accounts/SharedComponents/AccountIcon"
import { TRANSACTION_STATUS_LABELS } from "@/src/constants/transactions"
import type { DisplayRow } from "@/src/utils/transactions"

function CategoryDot({ icon, color, plain = false }: { icon?: string | null; color?: string | null; plain?: boolean }) {
  const Icon = icon ? (LucideIcons as any)[icon] as React.ElementType : LucideIcons.CircleDollarSign

  if (plain) return <Icon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />

  return (
    <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: color ?? "#6366f1", color: "white" }}>
      <Icon className="w-3.5 h-3.5" />
    </div>
  )
}

function NameCell({ row }: { row: DisplayRow }) {
  const cat      = row.category as any
  const hasSplit = row.splits && row.splits.length > 0
  const label    = (typeof row.name === "string" && row.name.trim()) || cat?.name || (row.type === "TRANSFER" ? "Transfer" : null)

  return (
    <div className="flex items-center gap-1.5 min-w-0">
      {hasSplit ? (
        <div className="w-6 h-6 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: "red", color: "white" }}>
          <BlendIcon className="w-3.5 h-3.5" />
        </div>
      ) : (
        <CategoryDot icon={cat?.icon} color={cat?.color} />
      )}
      <span className="text-sm font-medium truncate leading-snug">
        {label ?? <span className="text-muted-foreground italic">No name</span>}
      </span>
    </div>
  )
}

function CategoryCell({ row }: { row: DisplayRow }) {
  const cat = row.category as any

  if (row.type === "TRANSFER") return <span className="text-xs text-muted-foreground">—</span>

  if (row.splits && row.splits.length > 0) {
    return (
      <div className="flex items-center gap-1">
        <BlendIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
        <span className="text-sm truncate">Mixed Categories</span>
      </div>
    )
  }

  if (!cat) return <span className="text-xs text-muted-foreground">No category</span>

  return (
    <div className="flex items-center gap-1">
      <CategoryDot icon={cat.icon} color={cat.color} plain />
      <span className="text-sm truncate">{cat.name}</span>
    </div>
  )
}

function AccountCell({ row }: { row: DisplayRow }) {
  const acc = row.account
  if (!acc) return <span className="text-xs text-muted-foreground">No account</span>

  return (
    <div className="flex items-center gap-1">
      <AccountIcon type={acc.type} color={acc.color ?? "#6366f1"} size="xxs" plain />
      <span className="text-sm truncate">{acc.name}</span>
    </div>
  )
}

function StatusCell({ row }: { row: DisplayRow }) {
  if (!row.status) return <span className="text-xs text-muted-foreground">No status</span>
  return <Badge variant="outline">{TRANSACTION_STATUS_LABELS[row.status]}</Badge>
}

function AmountCell({ row }: { row: DisplayRow }) {
  const sign = row.type === "INCOME" ? "+" : row.type === "EXPENSE" ? "-" : ""

  return (
    <div className="flex justify-end">
      <span className={cn(
        "text-md font-semibold font-mono",
        row.type === "INCOME"   && "text-green-500",
        row.type === "EXPENSE"  && "text-red-500",
        row.type === "TRANSFER" && "text-indigo-500",
      )}>
        {sign}{formatCurrency(row.amount)}
      </span>
    </div>
  )
}

interface Options {
  onEdit?: (tx: DisplayRow) => void
}

export function TransactionTableColumns({ onEdit }: Options): ColumnDef<DisplayRow>[] {
  return [
    { id: "transaction", accessorKey: "name",     header: "", enableHiding: false, cell: ({ row }) => <NameCell row={row.original} /> },
    { accessorKey: "category", header: "",                                        cell: ({ row }) => <CategoryCell row={row.original} /> },
    { accessorKey: "account",  header: "",                                        cell: ({ row }) => <AccountCell row={row.original} /> },
    { accessorKey: "status",   header: "",                                        cell: ({ row }) => <StatusCell row={row.original} /> },
    {
      accessorKey: "amount",
      header:      () => <div className="text-right">Amount</div>,
      size: 80, minSize: 80,
      cell: ({ row }) => <AmountCell row={row.original} />,
    },
    {
      id: "chevron",
      header: "",
      size: 20, minSize: 20, maxSize: 20,
      cell: ({ row }) => (
        <div className="flex justify-center">
          <Button variant="ghost" size="icon-xs" onClick={() => onEdit?.(row.original)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      ),
    },
  ]
}