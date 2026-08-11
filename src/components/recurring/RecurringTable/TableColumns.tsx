// src/components/recurring/RecurringTableColumns.tsx
"use client"

import * as React from "react"
import * as LucideIcons from "lucide-react"
import type { ColumnDef } from "@tanstack/react-table"
import {
  MoreHorizontal, Pause, Play, Pencil, Trash2,
  CircleDollarSign, SkipForward,
} from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { Badge } from "@/src/components/ui/badge"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { AccountIcon } from "@/src/components/accounts/SharedComponents/AccountIcon"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { SerializedRecurring } from "@/src/types/recurring"

const FREQ_LABELS: Record<string, string> = {
  DAILY: "Daily", WEEKLY: "Weekly", BIWEEKLY: "Biweekly",
  MONTHLY: "Monthly", QUARTERLY: "Quarterly", YEARLY: "Yearly", CUSTOM: "Custom",
}

// ── date helpers ────────────────────────────────────────────────────────────

function daysUntil(date: string | Date) {
  const due = new Date(date), now = new Date()
  due.setHours(0, 0, 0, 0); now.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - now.getTime()) / 86_400_000)
}

function daysLabel(days: number): string {
  if (days < 0)   return "Overdue"
  if (days === 0) return "Due today"
  if (days === 1) return "In 1 day"
  return `In ${days} days`
}

function formatFullDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" })
}

// ── category dot ─────────────────────────────────────────────────────────────

function CategoryDot({ icon, color, plain = false }: { icon?: string | null; color?: string | null; plain?: boolean }) {
  const Icon = icon ? (LucideIcons as any)[icon] as React.ElementType : CircleDollarSign
  const bg   = color ?? "#6366f1"

  if (plain) {
    return (
      <div className="flex items-center justify-center shrink-0">
        <Icon className="w-3.5 h-3.5 text-muted-foreground" />
      </div>
    )
  }

  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
      style={{ backgroundColor: bg, color: "white" }}
    >
      <Icon className="w-3.5 h-3.5" />
    </div>
  )
}

// ── cells ─────────────────────────────────────────────────────────────────────

function NameCell({ row }: { row: SerializedRecurring }) {
  const cat = row.category as any
  return (
    <div className="flex items-center gap-1.5 min-w-0">
      <CategoryDot icon={cat?.icon} color={cat?.color} />
      <div className="min-w-0">
        <p className="text-sm font-medium truncate leading-snug">{row.name}</p>
        <p className="text-[11px] text-muted-foreground truncate -mt-0.5">
          {FREQ_LABELS[row.frequency] ?? row.frequency}
        </p>
      </div>
    </div>
  )
}

function DateCell({ row }: { row: SerializedRecurring }) {
  if (!row.nextDueAt) return <span className="text-xs text-muted-foreground">—</span>

  const days = daysUntil(row.nextDueAt)
  const soon = row.isActive && days <= 7 && days >= 0
  const overdue = row.isActive && days < 0

  return (
    <div className="flex items-center gap-2 min-w-0">
      <p className="text-sm tabular-nums truncate">{formatFullDate(row.nextDueAt)}</p>
      <p className={cn(
        "text-[11px] truncate",
        overdue ? "text-rose-500 font-medium" : soon ? "text-amber-500 font-medium" : "text-muted-foreground"
      )}>
        {daysLabel(days)}
      </p>
    </div>
  )
}

function AccountCell({ row }: { row: SerializedRecurring }) {
  const acc = row.account
  if (!acc) return <span className="text-xs text-muted-foreground">—</span>
  return (
    <div className="flex items-center gap-1">
      <AccountIcon type={acc.type} color={acc.color ?? "#6366f1"} size="xxs" plain />
      <span className="text-sm truncate">{acc.name}</span>
    </div>
  )
}

function CategoryCell({ row }: { row: SerializedRecurring }) {
  const cat = row.category as any
  if (!cat) return <span className="text-xs text-muted-foreground">No category</span>
  return (
    <div className="flex items-center gap-1">
      <CategoryDot icon={cat.icon} color={cat.color} plain />
      <span className="text-sm truncate">
        {cat.name}
      </span>
    </div>
  )
}

function StatusCell({ row }: { row: SerializedRecurring }) {
  return (
    <Badge variant="outline">
      {row.isActive ? "Active" : "Paused"}
    </Badge>
  )
}

function AmountCell({ row }: { row: SerializedRecurring }) {
  const sign = row.type === "INCOME" ? "+" : "-"
  return (
    <div className="flex justify-end">
      <span className={cn(
        "text-[14px] font-semibold font-mono",
        row.type === "INCOME" ? "text-emerald-500" : "text-rose-500"
      )}>
        {sign}{formatCurrency(row.amount)}
      </span>
    </div>
  )
}

// ── actions ───────────────────────────────────────────────────────────────────

interface Actions {
  onEdit:   (r: SerializedRecurring) => void
  onPause:  (r: SerializedRecurring) => void
  onResume: (r: SerializedRecurring) => void
  onDelete: (r: SerializedRecurring) => void
  onSkip:   (r: SerializedRecurring) => void
}

function ActionsCell({ row, actions }: { row: SerializedRecurring; actions: Actions }) {
  return (
    <div className="flex justify-center" onClick={e => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-xs">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => actions.onEdit(row)}>
            <Pencil className="size-3.5" /> Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {row.isActive ? (
            <DropdownMenuItem onClick={() => actions.onPause(row)}>
              <Pause className="size-3.5" /> Pause
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={() => actions.onResume(row)}>
              <Play className="size-3.5" /> Resume
            </DropdownMenuItem>
          )}
          <DropdownMenuItem disabled={!row.isActive} onClick={() => actions.onSkip(row)}>
            <SkipForward className="size-3.5" /> Skip next
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() => actions.onDelete(row)}
          >
            <Trash2 className="size-3.5" /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

// ── column defs ────────────────────────────────────────────────────────────────

export function recurringTableColumns(actions: Actions): ColumnDef<SerializedRecurring>[] {
  return [
    {
      id: "name",
      accessorKey: "name",
      header: "",
      cell: ({ row }) => <NameCell row={row.original} />,
    },
    {
      id: "nextDueAt",
      accessorKey: "nextDueAt",
      header: "",
      cell: ({ row }) => <DateCell row={row.original} />,
    },
    {
      id: "account",
      header: "",
      cell: ({ row }) => <AccountCell row={row.original} />,
    },
    {
      id: "category",
      header: "",
      cell: ({ row }) => <CategoryCell row={row.original} />,
    },
    {
      id: "status",
      header: "",
      cell: ({ row }) => <StatusCell row={row.original} />,
    },
    {
      id: "amount",
      accessorKey: "amount",
      header: () => <div className="text-right">Amount</div>,
      size: 80,
      minSize: 80,
      cell: ({ row }) => <AmountCell row={row.original} />,
    },
    {
      id: "actions",
      header: "",
      size: 40,
      minSize: 40,
      maxSize: 40,
      cell: ({ row }) => <ActionsCell row={row.original} actions={actions} />,
    },
  ]
}