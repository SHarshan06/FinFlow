"use client"

import * as React from "react"
import * as LucideIcons from "lucide-react"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { AccountType } from "@/src/types/accounts"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { ScrollArea } from "@/src/components/ui/scroll-area"
import { Separator } from "@/src/components/ui/separator"
import { Badge } from "@/src/components/ui/badge"
import { getRangeSince, type DateRange } from "@/src/lib/date-range"

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatTxDate(dateStr: string): string {
  const d = new Date(dateStr)
  return (
    d.toLocaleDateString("en-SG", { month: "short", day: "numeric" }) +
    ", " +
    d.toLocaleTimeString("en-SG", { hour: "numeric", minute: "2-digit", hour12: true })
  )
}

function isLoanType(type: AccountType) {
  return type === "LOAN"
}

function CategoryBubble({ icon, color }: { icon?: string | null; color?: string | null }) {
  const Icon = icon ? (LucideIcons as any)[icon] as React.ElementType : null
  const bg   = color ?? "#6366f1"
  return (
    <div
      className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
      style={{ backgroundColor: bg + "22", color: bg }}
    >
      {Icon
        ? <Icon className="w-4 h-4" />
        : <LucideIcons.CircleDollarSign className="w-4 h-4" />
      }
    </div>
  )
}

// ─── Liquid row ───────────────────────────────────────────────────────────────

function LiquidRow({ tx }: { tx: SerializedTransaction }) {
  const isIncome   = tx.type === "INCOME"
  const isTransfer = tx.type === "TRANSFER"
  const amount     = Number(tx.amount)

  const sign        = isIncome ? "+" : isTransfer ? "" : "-"
  const amountColor = isIncome
    ? "text-emerald-600 dark:text-emerald-400"
    : isTransfer
      ? "text-muted-foreground"
      : "text-foreground"

  const categoryName = tx.category?.name

  return (
    <div className="flex items-center gap-3 py-2.5">
      <CategoryBubble icon={tx.category?.icon} color={tx.category?.color} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate leading-snug">
          {tx.name || categoryName || (isTransfer ? "Transfer" : "—")}
        </p>
        <p className="text-[11px] text-muted-foreground leading-snug">
          {categoryName && <span>{categoryName} · </span>}
          {formatTxDate(String(tx.date))}
        </p>
      </div>
      <p className={cn("text-sm font-semibold font-mono shrink-0", amountColor)}>
        {sign}{formatCurrency(amount)}
      </p>
    </div>
  )
}

// ─── Loan row ─────────────────────────────────────────────────────────────────

function LoanRow({ tx }: { tx: SerializedTransaction }) {
  const amount = Number(tx.amount)

  return (
    <div className="flex items-center gap-3 py-2.5">
      <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
        <LucideIcons.ArrowDownLeft className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          <p className="text-sm font-medium leading-snug truncate">
            {tx.name || "Repayment"}
          </p>
          <Badge
            variant="outline"
            className="text-[10px] px-1.5 py-0 h-4 text-emerald-600 border-emerald-200 dark:border-emerald-800 shrink-0"
          >
            Repayment
          </Badge>
        </div>
        <p className="text-[11px] text-muted-foreground leading-snug">
          {formatTxDate(String(tx.date))}
        </p>
      </div>
      <p className="text-sm font-semibold font-mono shrink-0 text-emerald-600 dark:text-emerald-400">
        +{formatCurrency(amount)}
      </p>
    </div>
  )
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface RecentTransactionsProps {
  transactions: SerializedTransaction[]
  loading?:     boolean
  accountId:    string
  accountType:  AccountType
  range:        DateRange
  onViewAll?:   () => void
}

// ─── Component ────────────────────────────────────────────────────────────────

export function RecentTransactions({
  transactions,
  loading,
  accountId,
  accountType,
  range,
  onViewAll,
}: RecentTransactionsProps) {
  const isLoan = isLoanType(accountType)

  const rows = React.useMemo(() => {
    const since = range === "all" ? null : getRangeSince(range, new Date())

    return transactions
      .filter(tx =>
        tx.accountId === accountId &&
        !tx.deletedAt &&
        (!since || new Date(tx.date) >= since)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [transactions, accountId, range])

  return (
    <Card className="flex flex-col h-[270px] gap-0 pb-0 ring-0 border">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">
            {isLoan ? "Repayment Ledger" : "Recent Transactions"}
          </p>
          {onViewAll && (
            <button onClick={onViewAll} className="text-xs text-primary hover:underline">
              View all
            </button>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex-1 min-h-0 p-0">
        {loading ? (
          <div className="flex flex-col px-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-2.5">
                <div className="w-9 h-9 rounded-full bg-muted animate-pulse shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
                  <div className="h-2.5 bg-muted animate-pulse rounded w-1/3" />
                </div>
                <div className="h-3 bg-muted animate-pulse rounded w-12" />
              </div>
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
            No transactions yet
          </div>
        ) : (
          <ScrollArea className="h-full">
            <div className="flex flex-col px-4">
              {rows.map((tx, i) => (
                <React.Fragment key={tx.id}>
                  {i > 0 && <Separator className="opacity-50" />}
                  {isLoan ? <LoanRow tx={tx} /> : <LiquidRow tx={tx} />}
                </React.Fragment>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}