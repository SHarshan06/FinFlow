"use client"

import * as React from "react"
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ReferenceDot,
} from "recharts"
import { Minus } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { AccountBalanceDailyPoint } from "@/src/actions/analytics"
import { DATE_RANGES, DATE_RANGE_TREND_LABEL, type DateRange } from "@/src/lib/date-range"

function BalanceTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as AccountBalanceDailyPoint
  return (
    <div className="rounded-lg border bg-popover px-3 py-2.5 shadow-md text-xs min-w-[140px]">
      <p className="font-semibold text-foreground mb-1.5">{point.day}</p>
      <div className="flex items-center justify-between gap-4">
        <span className="text-muted-foreground">Balance</span>
        <span className={cn(
          "font-semibold font-mono",
          point.balance < 0 ? "text-destructive" : "text-foreground"
        )}>
          {formatCurrency(point.balance)}
        </span>
      </div>
    </div>
  )
}

function TrendPill({ first, last, range, invertGood }: {
  first:       number
  last:        number
  range:       DateRange
  invertGood?: boolean
}) {
  if (first === 0) return null
  const diff = last - first
  const pct  = (diff / Math.abs(first)) * 100

  const sign = diff >= 0 ? "+" : ""

  if (Math.abs(pct) < 0.01) return (
    <span className="text-xs text-muted-foreground flex items-center gap-1">
      <Minus className="w-3 h-3" /> 0% {DATE_RANGE_TREND_LABEL[range]}
    </span>
  )

  const up     = diff > 0
  const isGood = invertGood ? !up : up

  return (
    <span className={cn(
      "text-xs font-medium flex items-center gap-1",
      isGood ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
    )}>
      {sign}{pct.toFixed(1)}% ({sign}{formatCurrency(diff)})  {DATE_RANGE_TREND_LABEL[range]}
    </span>
  )
}

function formatY(value: number) {
  const abs  = Math.abs(value)
  const sign = value < 0 ? "-" : ""
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(1)}k`
  return `${sign}$${abs.toFixed(0)}`
}

// Format a date string "YYYY-MM-DD" into a short label, optionally including year
function formatTickLabel(isoDate: string, showYear: boolean): string {
  const d = new Date(isoDate)
  if (showYear) {
    return d.toLocaleString("default", { month: "short", year: "2-digit" })
  }
  return d.toLocaleString("default", { month: "short", day: "numeric" })
}

interface AccountBalanceChartProps {
  data:          AccountBalanceDailyPoint[]
  loading:       boolean
  range:         DateRange
  onRangeChange: (r: DateRange) => void
  isLiability:   boolean
  /** ISO string of the account's createdAt date, used for "No data before X" */
  accountCreatedAt?: string
}

export function AccountBalanceChart({
  data, loading, range, onRangeChange, isLiability, accountCreatedAt,
}: AccountBalanceChartProps) {
  const gradId   = React.useId().replace(/:/g, "")
  const earliest = data[0]
  const latest   = data[data.length - 1]
  const hasData  = data.length > 0
  const hasNeg   = data.some(d => d.balance < 0)

  const currentBal  = latest?.balance ?? 0
  const strokeColor = isLiability ? "#ef4444" : "var(--primary)"
  const gradColor   = isLiability ? "#ef4444" : "var(--primary)"

  // "No data before X" notice: show when the range extends before account creation
  const noDataBefore = React.useMemo(() => {
    if (!accountCreatedAt || !hasData) return null
    const created = new Date(accountCreatedAt)
    const rangeStart = (() => {
      const now = new Date()
      if (range === "1m")  return new Date(now.getFullYear(), now.getMonth() - 1 + 1, 1)
      if (range === "3m")  return new Date(now.getFullYear(), now.getMonth() - 3 + 1, 1)
      if (range === "6m")  return new Date(now.getFullYear(), now.getMonth() - 6 + 1, 1)
      if (range === "1y")  return new Date(now.getFullYear() - 1, now.getMonth() + 1, 1)
      return new Date(0)
    })()
    const createdDay    = new Date(created.getFullYear(), created.getMonth(), created.getDate())
    const rangeStartDay = new Date(rangeStart.getFullYear(), rangeStart.getMonth(), rangeStart.getDate())
    if (createdDay > rangeStartDay) {
      return created.toLocaleString("default", { month: "short", day: "numeric", year: "numeric" })
    }
    return null
  }, [accountCreatedAt, hasData, range, earliest])

  const showYear = range === "1y" || range === "all"

  const ticks = React.useMemo(() => {
    if (!hasData) return []

    // Target ~5 evenly spaced ticks
    const targetCount = 8
    const step = Math.max(1, Math.floor(data.length / targetCount))

    const result: string[] = []
    for (let i = 0; i < data.length - 1; i++) {
      if (i % step === 0) result.push(data[i].date)
    }
    // Always include the last point
    result.push(data[data.length - 1].date)
    return result
  }, [data, hasData])

  // Current-value marker on the last point
  const lastPoint = latest ?? null

  return (
    <Card className="ring-0 border">
      <CardHeader>
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold">Balance over Time</p>
            {/* Fixed-height row: value + trend pill always occupy the same vertical space,
                whether or not a trend pill actually renders. */}
            <div className="flex flex-row items-end gap-2 h-8">
              {hasData ? (
                <>
                  <p className={cn(
                    "text-2xl font-bold font-mono leading-none",
                    currentBal < 0 ? "text-destructive" : "text-foreground"
                  )}>
                    {formatCurrency(currentBal)}
                  </p>
                  {earliest && latest && earliest !== latest && (
                    <TrendPill
                      first={earliest.balance}
                      last={latest.balance}
                      range={range}
                      invertGood={isLiability}
                    />
                  )}
                </>
              ) : (
                <p className="text-2xl font-bold font-mono leading-none text-muted-foreground">—</p>
              )}
            </div>
          </div>

          {/* Right: range picker */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5 h-8 shrink-0">
              {DATE_RANGES.map(r => (
                <button
                  key={r.value}
                  onClick={() => onRangeChange(r.value)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors",
                    range === r.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
            {/* Always reserve this line's height; only show its text when relevant */}
            <p className={cn(
              "text-xs text-muted-foreground italic h-4 leading-4",
              !noDataBefore && "invisible"
            )}>
              No data before {noDataBefore ?? "—"}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 flex flex-col gap-3">
        {loading ? (
          <div className="h-[180px] flex items-center justify-center text-sm text-muted-foreground">
            Loading…
          </div>
        ) : !hasData ? (
          <div className="h-[180px] flex items-center justify-center text-sm text-muted-foreground">
            No transactions yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor={gradColor} stopOpacity={0.18} />
                  <stop offset="100%" stopColor={gradColor} stopOpacity={0}    />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.5}
              />

              {hasNeg && (
                <ReferenceLine
                  y={0}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="4 4"
                  strokeOpacity={0.4}
                />
              )}

              <XAxis
                dataKey="date"
                ticks={ticks}
                tickFormatter={(v) => formatTickLabel(v, showYear)}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                dy={6}
              />

              <YAxis
                tickFormatter={formatY}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                width={48}
                tickCount={4}
              />

              <Tooltip
                content={<BalanceTooltip />}
                cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              />

              <Area
                type="monotone"
                dataKey="balance"
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{ r: 4, fill: strokeColor, strokeWidth: 0 }}
              />

              {/* Current-value marker on the last data point */}
              {lastPoint && (
                <ReferenceDot
                  x={lastPoint.date}
                  y={lastPoint.balance}
                  r={4}
                  fill={strokeColor}
                  stroke="var(--background)"
                  strokeWidth={2}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}