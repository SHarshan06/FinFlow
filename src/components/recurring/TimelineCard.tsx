// src/components/recurring/RecurringTimelineCard.tsx
"use client"

import * as React from "react"
import { CalendarClock } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/src/components/ui/tooltip"
import { Separator } from "../ui/separator"
import { cn } from "@/src/lib/utils"
import { formatCurrency } from "@/src/constants/accounts"
import type { SerializedRecurring } from "@/src/types/recurring"

function daysUntil(date: string | Date) {
  const due = new Date(date), now = new Date()
  due.setHours(0, 0, 0, 0); now.setHours(0, 0, 0, 0)
  return Math.round((due.getTime() - now.getTime()) / 86_400_000)
}

const TICKS = [0, 7, 14, 21, 30]
const WEEK_BUCKETS = [
  { label: "This week", from: 0,  to: 6 },
  { label: "Week 2",    from: 7,  to: 13 },
  { label: "Week 3",    from: 14, to: 20 },
  { label: "Week 4",    from: 21, to: 30 },
]

type UpcomingItem = SerializedRecurring & { days: number }

interface RecurringTimelineCardProps {
  recurrings: SerializedRecurring[]
}

export function RecurringTimelineCard({ recurrings }: RecurringTimelineCardProps) {
  const upcoming = React.useMemo(() =>
    recurrings
      .filter(r => r.isActive && r.nextDueAt)
      .map(r => ({ ...r, days: daysUntil(r.nextDueAt!) }))
      .filter(r => r.days >= 0 && r.days <= 30)
      .sort((a, b) => a.days - b.days)
  , [recurrings])

  const dayGroups = React.useMemo(() => {
    const map = new Map<number, UpcomingItem[]>()
    for (const r of upcoming) {
      const arr = map.get(r.days) ?? []
      arr.push(r)
      map.set(r.days, arr)
    }
    return [...map.entries()]
      .map(([days, items]) => ({ days, items }))
      .sort((a, b) => a.days - b.days)
  }, [upcoming])

  const weeklyStats = React.useMemo(() =>
    WEEK_BUCKETS.map(b => {
      const items = upcoming.filter(r => r.days >= b.from && r.days <= b.to)
      const amount = items.reduce((s, r) => s + (r.type === "EXPENSE" ? r.amount : 0), 0)
      return { ...b, count: items.length, amount }
    })
  , [upcoming])

  const totalDue = upcoming.reduce((s, r) => s + (r.type === "EXPENSE" ? r.amount : 0), 0)

  return (
    <Card className="ring-0 border h-full gap-0">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Next 30 Days</p>

          {upcoming.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {upcoming.length} upcoming
              {totalDue > 0 && (
                <>
                  {" · "}
                  <span className="font-mono">
                    {formatCurrency(totalDue)}
                  </span>
                  {" due"}
                </>
              )}
            </p>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-4 h-full">
        {upcoming.length === 0 ? (
          <div className="h-[140px] flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <CalendarClock className="size-7 opacity-30" />
            <span className="text-sm">No upcoming recurring</span>
          </div>
        ) : (
          <TooltipProvider delayDuration={150}>
            <div className="relative px-3 pt-3 pb-5">
              <div className="absolute top-1/2 left-0 right-0 h-px bg-input -translate-y-1/2" />

              {TICKS.map(t => {
                const isFirst = t === TICKS[0]
                const isLast  = t === TICKS[TICKS.length - 1]
                return (
                  <div key={t} className="absolute top-1/2 -translate-y-1/2" style={{ left: `${(t / 30) * 100}%` }}>
                    <div
                      className={cn(
                        "w-px h-2 bg-border",
                        isFirst ? "" : isLast ? "-translate-x-full" : "-translate-x-1/2"
                      )}
                    />
                    <span
                      className={cn(
                        "absolute top-3 text-[10px] text-foreground whitespace-nowrap",
                        isFirst ? "left-0" : isLast ? "right-0" : "left-1/2 -translate-x-1/2"
                      )}
                    >
                      {t === 0 ? "Today" : `${t}d`}
                    </span>
                  </div>
                )
              })}

              {dayGroups.map(({ days, items }) => {
                const allIncome  = items.every(i => i.type === "INCOME")
                const allExpense = items.every(i => i.type === "EXPENSE")
                const dotColor = allIncome ? "bg-emerald-500" : allExpense ? "bg-rose-500" : "bg-violet-500"

                return (
                  <Tooltip key={days}>
                    <TooltipTrigger asChild>
                      <div
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 cursor-default"
                        style={{ left: `${(days / 30) * 100}%` }}
                      >
                        <div className={cn("w-2.5 h-2.5 rounded-full ring-2 ring-background transition-transform hover:scale-125", dotColor)} />
                        {items.length > 1 && (
                          <span className="absolute -top-1.5 -right-1.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-foreground text-background text-[8px] font-semibold leading-none ring-2 ring-background">
                            {items.length}
                          </span>
                        )}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="p-2">
                      <div className="flex flex-col gap-1.5 min-w-[140px]">
                        <p className="text-xs px-0.5">
                          {days === 0 ? "Today" : `In ${days} day${days === 1 ? "" : "s"}`}
                        </p>
                        {items.map(i => (
                          <div key={i.id} className="flex items-center justify-between gap-3 text-xs">
                            <span className="truncate">{i.name}</span>
                            <span className={cn(
                              "shrink-0 font-medium font-mono",
                              i.type === "INCOME" ? "text-emerald-400" : "text-rose-400"
                            )}>
                              {i.type === "INCOME" ? "+" : "−"}{formatCurrency(i.amount)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </TooltipContent>
                  </Tooltip>
                )
              })}
            </div>

						{/* weekly breakdown — small shadcn cards, anchored to the bottom */}
						<div className="grid grid-cols-4 gap-2 mt-auto p-0">
							{weeklyStats.map(w => (
								<Card
									key={w.label}
									className={cn(
										"ring-0 border shadow-none gap-0 p-0 bg-muted/30",
										w.count === 0 && "bg-transparent border-dashed"
									)}
								>
									<CardContent className="flex flex-col gap-1 p-3 min-w-0">
										<p className="text-xs text-muted-foreground truncate">{w.label}</p>
										<p className={cn(
											"text-sm font-semibold font-mono truncate",
											w.count === 0 && "text-muted-foreground/50"
										)}>
											{w.count > 0 ? formatCurrency(w.amount) : "—"}
										</p>
										<p className="text-[11px] text-muted-foreground">
											{w.count} due
										</p>
									</CardContent>
								</Card>
							))}
						</div>
          </TooltipProvider>
        )}
      </CardContent>
    </Card>
  )
}