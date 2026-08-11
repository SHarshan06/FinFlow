"use client"

import * as React from "react"
import { Search, X } from "lucide-react"
import { Input } from "@/src/components/ui/input"
import { Button } from "@/src/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/src/components/ui/tabs"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/src/components/ui/select"

export type RecurringTab = "ALL" | "ACTIVE" | "PAUSED"
export type RecurringTypeFilter = "ALL" | "INCOME" | "EXPENSE"

const TABS: { value: RecurringTab; label: string }[] = [
  { value: "ALL",    label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "PAUSED", label: "Paused" },
]

interface RecurringFilterToolbarProps {
  counts:         Record<RecurringTab, number>
  activeTab:      RecurringTab
  onTabChange:    (t: RecurringTab) => void
  globalFilter:   string
  onGlobalFilter: (v: string) => void
  typeFilter:     RecurringTypeFilter
  onTypeFilter:   (v: RecurringTypeFilter) => void
  onClearAll:     () => void
}

export function RecurringFilterToolbar({
  counts, activeTab, onTabChange,
  globalFilter, onGlobalFilter,
  typeFilter, onTypeFilter,
  onClearAll,
}: RecurringFilterToolbarProps) {
  const hasFilters = globalFilter || typeFilter !== "ALL"

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b justify-between">
      <Tabs value={activeTab} onValueChange={v => onTabChange(v as RecurringTab)}>
        <TabsList>
          {TABS.map(tab => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5 px-3">
              {tab.label}
              <span className="text-[10px] tabular-nums text-muted-foreground">
                {counts[tab.value]}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

			<div className="flex flex-row items-center gap-2">
				{hasFilters && (
					<Button variant="ghost" size="sm" className="h-9 text-xs text-muted-foreground" onClick={onClearAll}>
						Clear
					</Button>
				)}
				<div className="relative w-66">
					<Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
					<Input
						placeholder="Search recurring…"
						value={globalFilter}
						onChange={e => onGlobalFilter(e.target.value)}
						className="pl-8 h-9 text-sm"
					/>
					{globalFilter && (
						<button
							onClick={() => onGlobalFilter("")}
							className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
						>
							<X className="size-3" />
						</button>
					)}
				</div>

				<Select value={typeFilter} onValueChange={v => onTypeFilter(v as RecurringTypeFilter)}>
					<SelectTrigger className="data-[size=default]:h-9 w-32 text-xs">
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="ALL" className="text-xs">All types</SelectItem>
						<SelectItem value="INCOME" className="text-xs">Income</SelectItem>
						<SelectItem value="EXPENSE" className="text-xs">Expense</SelectItem>
					</SelectContent>
				</Select>
			</div>
    </div>
  )
}