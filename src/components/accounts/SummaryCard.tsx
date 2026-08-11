"use client"

import * as React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Separator } from "@/src/components/ui/separator"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { SerializedAccount } from "@/src/types/accounts"

const ASSET_GROUP_ORDER = [
  "Cash & Equivalents",
  "Debit Cards",
  "Investments",
  "Other",
] as const

const LIABILITY_GROUP_ORDER = [
  "Credit Cards",
  "Loans",
] as const

const TYPE_TO_GROUP: Record<SerializedAccount["type"], string> = {
  BANK:        "Cash & Equivalents",
  CASH:        "Cash & Equivalents",
  E_WALLET:    "Cash & Equivalents",
  SAVINGS:     "Cash & Equivalents",
  CREDIT_CARD: "Credit Cards",
  DEBIT_CARD:  "Debit Cards",
  INVESTMENT:  "Investments",
  LOAN:        "Loans",
  OTHER:       "Other",
}

const GROUP_COLOR_MAP: Record<string, string> = {
  "Cash & Equivalents": "#6366f1",
  "Debit Cards":        "#f97316",
  "Credit Cards":       "#ef4444",
  "Investments":        "#0ea5e9",
  "Loans":              "#10b981",
  "Other":              "#64748b",
}

interface Segment {
  label: string
  color: string
  total: number
  hasAccounts: boolean
}

type ViewMode = "totals" | "percent"

function buildSegments(
  accounts: SerializedAccount[],
  groupOrder: readonly string[]
): Segment[] {
  const groupTotals: Record<string, number> = {}
  const groupCounts: Record<string, number> = {}
  groupOrder.forEach(group => { groupTotals[group] = 0; groupCounts[group] = 0 })

  accounts.forEach(account => {
    if (account.isArchived) return
    const group = TYPE_TO_GROUP[account.type]
    if (group && group in groupTotals) {
      groupTotals[group] += Math.abs(Number(account.balance))
      groupCounts[group] += 1
    }
  })

  return groupOrder
    .map(group => ({
      label:       group,
      color:       GROUP_COLOR_MAP[group] || "#64748b",
      total:       groupTotals[group],
      hasAccounts: groupCounts[group] > 0,
    }))
    .filter(g => g.total > 0 || g.hasAccounts)
}

export function SummaryCard({ accounts }: { accounts: SerializedAccount[] }) {
  const [mode, setMode] = React.useState<ViewMode>("totals")

  const assetSegments      = buildSegments(accounts, ASSET_GROUP_ORDER)
  const liabilitySegments  = buildSegments(accounts, LIABILITY_GROUP_ORDER)
  const totalAssets        = assetSegments.reduce((s, g) => s + g.total, 0)
  const totalLiabilities   = liabilitySegments.reduce((s, g) => s + g.total, 0)
  const netWorth           = totalAssets - totalLiabilities

  const renderSection = (title: string, segments: Segment[]) => {
    const total = segments.reduce((s, g) => s + g.total, 0)
    const sum = segments.reduce((s, g) => s + g.total, 0)

    return (
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <p className="text-md font-bold font-mono">{formatCurrency(total)}</p>
        </div>

        {/* Stacked Bar */}
        {sum === 0 ? (
          <div className="h-1.5 rounded-full bg-muted w-full" />
        ) : (
          <div className="flex h-1.5 w-full rounded-full overflow-hidden gap-px">
            {segments.map((g, i) => (
              <div
                key={i}
                className="h-full"
                style={{
                  backgroundColor: g.color,
                  width: `${(g.total / sum) * 100}%`,
                }}
              />
            ))}
          </div>
        )}

        {/* Legend */}
        {segments.length === 0 ? (
          <p className="text-xs text-muted-foreground">No accounts</p>
        ) : (
          <div className="flex flex-col gap-2">
            {segments.map(g => {
              const pct = total > 0 ? (g.total / total) * 100 : 0
              return (
                <div key={g.label} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: g.color }}
                    />
                    <span className="text-[11px] text-muted-foreground truncate">{g.label}</span>
                  </div>
                  <span className="text-[11px] font-mono text-foreground shrink-0">
                    {mode === "percent"
                      ? (total > 0 ? `${pct.toFixed(1)}%` : "0%")
                      : formatCurrency(g.total)}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  return (
    <Card className="ring-0 border">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Summary</CardTitle>
          <div className="flex items-center gap-0.5 rounded-md bg-muted p-0.5">
            {(["totals", "percent"] as const).map(m => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={cn(
                  "px-2.5 py-1 rounded-sm text-xs font-medium capitalize transition-colors",
                  mode === m
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {renderSection("Assets", assetSegments)}
        <Separator />
        {renderSection("Liabilities", liabilitySegments)}
        <Separator />
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-muted-foreground">Net Worth</p>
          <p className={cn(
            "text-md font-bold font-mono",
            netWorth < 0 ? "text-red-500 dark:text-red-400" : "text-foreground"
          )}>
            {formatCurrency(netWorth)}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}