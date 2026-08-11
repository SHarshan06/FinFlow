"use client"

import * as React from "react"
import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
} from "recharts"
import { Minus } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import { getNetWorthSnapshots } from "@/src/actions/analytics"
import type { NetWorthPoint, NetWorthResult } from "@/src/actions/analytics"

type Range    = "1m" | "3m" | "6m" | "1y"
type ViewMode = "netWorth" | "assets" | "liabilities"

const RANGES: { value: Range; label: string }[] = [
  { value: "1m", label: "1M" },
  { value: "3m", label: "3M" },
  { value: "6m", label: "6M" },
  { value: "1y", label: "1Y" },
]

const VIEWS: { value: ViewMode; label: string }[] = [
  { value: "netWorth",    label: "Net Worth"   },
  { value: "assets",      label: "Assets"      },
  { value: "liabilities", label: "Liabilities" },
]

const RANGE_LABEL: Record<Range, string> = {
  "1m": "vs last month",
  "3m": "vs 3 months ago",
  "6m": "vs 6 months ago",
  "1y": "vs last year",
}

const LINE_COLOR: Record<ViewMode, string> = {
  netWorth:    "var(--primary)",
  assets:      "#10b981",
  liabilities: "#ef4444",
}

const TICK_INTERVAL: Record<Range, number> = {
  "1m":  6,
  "3m": 14,
  "6m": 30,
  "1y": 60,
}

function formatY(value: number) {
  const abs  = Math.abs(value)
  const sign = value < 0 ? "-" : ""
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`
  if (abs >= 1_000)     return `${sign}$${(abs / 1_000).toFixed(1)}k`
  return `${sign}$${abs.toFixed(0)}`
}

function NetWorthTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null
  const point = payload[0].payload as NetWorthPoint
  if (point.netWorth == null && point.assets == null && point.liabilities == null) return null

  return (
    <div className="rounded-lg border bg-popover px-3 py-2.5 shadow-md text-xs min-w-[170px]">
      <p className="font-semibold text-foreground mb-2">{point.day}</p>
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Net Worth</span>
          <span className={cn(
            "font-semibold font-mono",
            (point.netWorth ?? 0) < 0 ? "text-destructive" : "text-foreground"
          )}>
            {point.netWorth != null ? formatCurrency(point.netWorth) : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Assets</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-mono">
            {point.assets != null ? formatCurrency(point.assets) : "—"}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Liabilities</span>
          <span className="text-destructive font-mono">
            {point.liabilities != null ? formatCurrency(point.liabilities) : "—"}
          </span>
        </div>
      </div>
    </div>
  )
}

function TrendPill({ first, last, range, invertGood }: {
  first:       number
  last:        number
  range:       Range
  invertGood?: boolean
}) {
  if (first === 0) return null
  const diff = last - first
  const pct  = (diff / Math.abs(first)) * 100

  if (Math.abs(pct) < 0.01) return (
    <span className="text-xs text-muted-foreground flex items-center gap-1">
      <Minus className="w-3 h-3" /> 0%  {RANGE_LABEL[range]}
    </span>
  )

  const up     = diff > 0
  const isGood = invertGood ? !up : up

  return (
    <span className={cn(
      "text-xs font-medium flex items-center gap-1",
      isGood ? "text-emerald-600 dark:text-emerald-400" : "text-destructive"
    )}>
        {up ? "+" : ""}{pct.toFixed(1)}% {RANGE_LABEL[range]}
    </span>
  )
}

interface NetWorthChartProps {
  initialData: NetWorthResult
}

export function NetWorthChart({ initialData }: NetWorthChartProps) {
  const [range,   setRange]   = React.useState<Range>("6m")
  const [view,    setView]    = React.useState<ViewMode>("netWorth")
  const [data,    setData]    = React.useState<NetWorthResult>(initialData)
  const [loading, setLoading] = React.useState(false)

  const gradId = React.useId().replace(/:/g, "")

  React.useEffect(() => {
    let cancelled = false
    setLoading(true)
    getNetWorthSnapshots(range).then(result => {
      if (!cancelled) { setData(result); setLoading(false) }
    }).catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [range])

  const dataKey     = view === "assets" ? "assets" : view === "liabilities" ? "liabilities" : "netWorth"
  const strokeColor = LINE_COLOR[view]
  const points      = data.points

  const firstReal = points.find(p => p[dataKey] != null)
  const lastReal  = [...points].reverse().find(p => p[dataKey] != null)
  const hasData   = !!firstReal

  const displayValue = view === "liabilities"
    ? data.current.totalLiabilities
    : view === "assets"
      ? data.current.totalAssets
      : data.current.netWorth

  const hasNeg = points.some(p => (p[dataKey] ?? 0) < 0)
  const viewLabel = VIEWS.find(v => v.value === view)?.label ?? "Net Worth"

  const tickInterval = TICK_INTERVAL[range]
  const ticks = points
    .filter((_, i) => i % tickInterval === 0 || i === points.length - 1)
    .map(p => p.day)

  return (
    <Card className="ring-0 border">
      <CardHeader>
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex flex-col gap-0.5">
            <CardTitle className="text-sm font-semibold">{viewLabel}</CardTitle>
            {hasData && (
              <div className="flex flex-row items-end gap-2">
                <p className={cn(
                  "text-2xl font-bold font-mono leading-none",
                  displayValue < 0 ? "text-destructive" : "text-foreground"
                )}>
                  {formatCurrency(displayValue)}
                </p>
                {firstReal && lastReal && firstReal !== lastReal && (
                  <TrendPill
                    first={firstReal[dataKey] ?? 0}
                    last={lastReal[dataKey]   ?? 0}
                    range={range}
                    invertGood={view === "liabilities"}
                  />
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5 h-8">
              {VIEWS.map(v => (
                <button
                  key={v.value}
                  onClick={() => setView(v.value)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors",
                    view === v.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {v.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 rounded-lg bg-muted p-0.5 h-8">
              {RANGES.map(r => (
                <button
                  key={r.value}
                  onClick={() => setRange(r.value)}
                  className={cn(
                    "px-2.5 py-1.5 rounded-sm text-xs font-medium transition-colors",
                    range === r.value
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                    loading && "opacity-50 pointer-events-none"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        {loading ? (
          <div className="h-[180px] flex items-center justify-center text-sm text-muted-foreground">
            Loading…
          </div>
        ) : !hasData ? (
          <div className="h-[180px] flex items-center justify-center text-sm text-muted-foreground">
            No data yet
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={points} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor={strokeColor} stopOpacity={0.2} />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity={0}   />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--border)"
                strokeOpacity={0.6}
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
                dataKey="day"
                ticks={ticks}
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
                width={52}
                tickCount={4}
              />
              <Tooltip
                content={<NetWorthTooltip />}
                cursor={{ stroke: "var(--border)", strokeWidth: 1 }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={strokeColor}
                strokeWidth={2}
                fill={`url(#${gradId})`}
                dot={false}
                activeDot={{ r: 4, fill: strokeColor, strokeWidth: 0 }}
                connectNulls={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  )
}