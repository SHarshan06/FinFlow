"use client"

import * as React from "react"
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { formatCurrency } from "@/src/constants/accounts"
import type { CategorySpendPoint } from "@/src/actions/analytics"
import { ScrollArea } from "../../ui/scroll-area"
import { DATE_RANGE_PERIOD_LABEL, type DateRange } from "@/src/lib/date-range"
import { Badge } from "../../ui/badge"

function DonutTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const d = payload[0].payload as CategorySpendPoint
  return (
    <div className="rounded-lg border bg-popover px-3 py-2 shadow-md text-xs min-w-[130px]">
      <p className="font-semibold text-foreground mb-1">{d.name}</p>
      <div className="flex justify-between gap-4">
        <span className="text-muted-foreground">Amount</span>
        <span className="font-semibold font-mono">{formatCurrency(d.amount)}</span>
      </div>
      <div className="flex justify-between gap-4">
        <span className="text-muted-foreground">Share</span>
        <span className="font-semibold font-mono">{d.percent}%</span>
      </div>
    </div>
  )
}

interface SpendingBreakdownProps {
  data:    CategorySpendPoint[]
  total:   number
  loading: boolean
  range:   DateRange
  /** Loans typically don't have categorized transactions (just payments/principal/interest) */
  isLoan?: boolean
}

export function SpendingBreakdown({ data, total, loading, range, isLoan }: SpendingBreakdownProps) {
  const periodLabel = DATE_RANGE_PERIOD_LABEL[range]
  const title = isLoan ? "Payment Breakdown" : "Spending Breakdown"

  return (
    <Card className="h-full ring-0 border">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">{title}</p>
          <Badge variant="secondary">{periodLabel}</Badge>
        </div>
      </CardHeader>

      <CardContent className="pt-4">
        {loading ? (
          <div className="h-[170px] flex items-center justify-center text-sm text-muted-foreground">
            Loading…
          </div>
        ) : total === 0 ? (
          <div className="h-[170px] flex items-center justify-center text-center text-sm text-muted-foreground px-4">
            {isLoan
              ? `No categorized activity ${periodLabel} — loans typically track payments, not spending categories.`
              : `No expenses ${periodLabel}`}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <div className="relative shrink-0 w-[170px] h-[170px]">
              <div className="absolute inset-0" style={{ zIndex: 10 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data}
                      dataKey="amount"
                      cx="50%"
                      cy="50%"
                      innerRadius={54}
                      outerRadius={84}
                      paddingAngle={2}
                      startAngle={90}
                      endAngle={-270}
                      strokeWidth={0}
                    >
                      {data.map(c => <Cell key={c.id} fill={c.color} />)}
                    </Pie>
                    <Tooltip content={<DonutTooltip />} wrapperStyle={{ zIndex: 50 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none" style={{ zIndex: 0 }}>
                <p className="text-sm text-muted-foreground leading-none mb-0.5">Total</p>
                <p className="text-lg font-bold font-mono leading-none">{formatCurrency(total)}</p>
              </div>
            </div>

            <div className="flex-1 min-w-0 min-h-0">
              <ScrollArea className="h-[170px]">
                <div className="flex flex-col gap-1.5 pr-2 min-h-[170px] justify-center">
                  {data.map(c => (
                    <div key={c.id} className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: c.color }}
                      />
                      <span className="text-xs text-muted-foreground truncate flex-1">{c.name}</span>
                      <span className="text-[11px] font-semibold font-mono shrink-0">{formatCurrency(c.amount)}</span>
                      <span className="text-xs text-muted-foreground w-7 text-right shrink-0">{c.percent}%</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}