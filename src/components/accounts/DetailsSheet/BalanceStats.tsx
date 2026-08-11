"use client"

import * as React from "react"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import type { AccountBalanceStats } from "@/src/actions/analytics"
import { DATE_RANGE_PERIOD_LABEL, type DateRange } from "@/src/lib/date-range"

interface AccountBalanceStatsProps {
  stats:       AccountBalanceStats | null
  loading:     boolean
  isLiability: boolean
  range:       DateRange
}

export function AccountBalanceStatCards({
  stats, loading, isLiability, range,
}: AccountBalanceStatsProps) {
  if (loading) {
    return <Card className="h-full min-h-[220px] animate-pulse border" />
  }

  if (!stats) return null

  const netUp     = stats.netChange >= 0
  const netIsGood = isLiability ? !netUp : netUp
  const netSign   = netUp ? "+" : ""
  const periodLabel = DATE_RANGE_PERIOD_LABEL[range]

  const totalMoved = stats.periodIncome + stats.periodExpense
  const inPct  = totalMoved > 0 ? (stats.periodIncome  / totalMoved) * 100 : 0
  const outPct = totalMoved > 0 ? (stats.periodExpense / totalMoved) * 100 : 0

  // Liability accounts (credit card, loan) don't have "income" — money coming in is a
  // payment paying down the debt, and money going out is a new charge adding to it.
  const cardTitle    = isLiability ? "Payments & Charges" : "Cash Flow"
  const netChangeLabel = isLiability ? "Balance change" : "Net change"
  const totalMovedLabel = isLiability ? "Total activity" : "Total moved"
  const inLabel  = isLiability ? "paid down"  : "in"
  const outLabel = isLiability ? "charged"    : "out"

  return (
    <Card className="ring-0 border h-full">
      {/* Header */}
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">{cardTitle}</p>
          <Badge variant="secondary">
            {periodLabel}
          </Badge>
        </div>
      </CardHeader>

      {/* Proportion bar */}
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden flex">
            {totalMoved === 0 ? (
              <div className="h-full w-full bg-muted" />
            ) : (
              <>
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${inPct}%` }}
                />
                <div
                  className="h-full bg-destructive"
                  style={{ width: `${outPct}%` }}
                />
              </>
            )}
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-1.5 text-muted-foreground font-mono">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {formatCurrency(stats.periodIncome)} {inLabel}
            </span>
            <span className="flex items-center gap-1.5 text-muted-foreground font-mono">
              {formatCurrency(stats.periodExpense)} {outLabel}
              <span className="size-1.5 rounded-full bg-destructive" />
            </span>
          </div>
        </div>

        <div className="h-px bg-border" />

        {/* Net change + total moved */}
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs text-muted-foreground mb-1">{netChangeLabel}</p>
            <p className={cn(
              "text-2xl font-semibold tracking-tight font-mono",
              netIsGood ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
            )}>
              {netSign}{formatCurrency(stats.netChange)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground mb-1">{totalMovedLabel}</p>
            <p className="text-sm font-medium text-foreground font-mono">
              {formatCurrency(totalMoved)}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}