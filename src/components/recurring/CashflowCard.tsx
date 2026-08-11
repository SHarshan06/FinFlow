"use client"

import { AlertTriangle, PauseCircle } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { SerializedRecurring } from "@/src/types/recurring"
import { Separator } from "../ui/separator"

// ── shared helpers ──────────────────────────────────────────────
const FREQ_PER_MONTH: Record<string, number> = {
  DAILY: 30.4375, WEEKLY: 4.345, BIWEEKLY: 2.1725,
  MONTHLY: 1, QUARTERLY: 1 / 3, YEARLY: 1 / 12,
}
function monthlyEquivalent(r: SerializedRecurring) {
  if (r.frequency === "CUSTOM") return r.amount * (30.4375 / (r.customDays ?? 30))
  return r.amount * (FREQ_PER_MONTH[r.frequency] ?? 0)
}
function daysUntil(date: string | Date) {
  const due = new Date(date), now = new Date()
  due.setHours(0, 0, 0, 0); now.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - now.getTime()) / 86_400_000)
}

interface Props { recurrings: SerializedRecurring[] }

// ── cashflow bar ────────────────────────────────────────────
export function RecurringCashflowCard({ recurrings }: Props) {
  const active = recurrings.filter(r => r.isActive)
  const paused = recurrings.filter(r => !r.isActive)
  const income  = active.filter(r => r.type === "INCOME")
  const expense = active.filter(r => r.type === "EXPENSE")

  const monthlyIncome  = income.reduce((s, r) => s + monthlyEquivalent(r), 0)
  const monthlyExpense = expense.reduce((s, r) => s + monthlyEquivalent(r), 0)
  const net   = monthlyIncome - monthlyExpense
  const total = monthlyIncome + monthlyExpense

  const incomePct  = total > 0 ? (monthlyIncome / total) * 100 : 0
  const expensePct = total > 0 ? (monthlyExpense / total) * 100 : 0

  // Biggest single expense — meaningful the moment there are 2+ to compare
  const biggest = [...expense].sort((a, b) => monthlyEquivalent(b) - monthlyEquivalent(a))[0]
  const biggestAmt = biggest ? monthlyEquivalent(biggest) : 0
  const biggestPct = monthlyExpense > 0 ? Math.round((biggestAmt / monthlyExpense) * 100) : 0
  const showBiggest = expense.length >= 2

  const annualized = net * 12
  const overdue = active.filter(r => r.nextDueAt && daysUntil(r.nextDueAt) < 0)

  return (
    <Card className="ring-0 border h-full">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Monthly Recurring</p>
          <Badge variant="secondary" className="text-xs font-normal">
            {active.length} active{paused.length > 0 ? ` · ${paused.length} paused` : ""}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {overdue.length > 0 && (
          <div className="flex items-center gap-2 rounded-md bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 px-3 py-2">
            <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
            <p className="text-xs text-red-600 dark:text-red-400">
              {overdue.length} overdue — {overdue.map(r => r.name).slice(0, 2).join(", ")}{overdue.length > 2 ? "…" : ""}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex h-3 w-full rounded-full overflow-hidden bg-muted">
            {incomePct > 0 && <div className="bg-emerald-500 h-full" style={{ width: `${incomePct}%` }} />}
            {expensePct > 0 && <div className="bg-rose-500 h-full ml-auto" style={{ width: `${expensePct}%` }} />}
          </div>
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span className="flex items-center gap-1.5 font-mono">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {formatCurrency(monthlyIncome)} in
            </span>
            <span className="flex items-center gap-1.5 font-mono">
              {formatCurrency(monthlyExpense)} out
              <span className="w-2 h-2 rounded-full bg-rose-500" />
            </span>
          </div>
        </div>

        <div className="flex items-end justify-between pt-3 border-t border-border gap-4">
          <div className="flex flex-col gap-0.5 shrink-0">
            <p className="text-xs text-muted-foreground">Net monthly</p>
            <p className={cn(
              "text-lg font-bold font-mono tracking-tight",
              net >= 0 ? "text-emerald-500" : "text-rose-500"
            )}>
              {net >= 0 ? "+" : "−"}{formatCurrency(Math.abs(net))}
            </p>
            <p className="flex flex-row text-[11px] text-muted-foreground">
               <span className="font-mono">{formatCurrency(Math.abs(annualized))}</span>/yr {annualized >= 0 ? "gained" : "committed"}
            </p>
          </div>

          {showBiggest && biggest ? (
            <div className="flex flex-col gap-0.5 text-right">
              <p className="text-xs text-muted-foreground">Biggest expense</p>
              <p className="text-lg font-semibold">{biggest.name}</p>
              <p className="flex flex-row text-[11px] text-muted-foreground">
                <span className="font-mono">{formatCurrency(biggestAmt)}</span>/mo · {biggestPct}% of spend
              </p>
            </div>
          ) : paused.length > 0 ? (
            <p className="text-xs text-muted-foreground text-right flex items-center gap-1">
              <PauseCircle className="w-3.5 h-3.5" />
              {paused.length} paused
            </p>
          ) : null}
        </div>
      </CardContent>
    </Card>
  )
}