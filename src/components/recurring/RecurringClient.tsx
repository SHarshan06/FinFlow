"use client"

import * as React from "react"
import { Plus, RefreshCw } from "lucide-react"
import { toast } from "sonner"

import { Button }    from "@/src/components/ui/button"

import { getRecurringTransactions, skipRecurringTransaction } from "@/src/actions/recurring"
import type { SerializedRecurring } from "@/src/types/recurring"
import type { SerializedAccount }   from "@/src/types/accounts"
import type { Category }            from "@/src/types/categories"
import { cn } from "@/src/lib/utils"
import { RecurringDataTable } from "./RecurringTable/DataTable"
import { RecurringManageSheet } from "./RecurringSheet/ManageSheet"
import { RecurringCashflowCard } from "./CashflowCard"
import { RecurringTimelineCard } from "./TimelineCard"

interface RecurringClientProps {
  initialRecurrings: SerializedRecurring[]
  accounts:          SerializedAccount[]
  categories:        Category[]
}

export function RecurringClient({
  initialRecurrings, accounts, categories,
}: RecurringClientProps) {
  const [recurrings, setRecurrings] = React.useState(initialRecurrings)
  const [loading,    setLoading]    = React.useState(false)

  const [sheetOpen,  setSheetOpen]  = React.useState(false)
  const [target,     setTarget]     = React.useState<SerializedRecurring | null>(null)

  async function refetch(silent = false) {
    if (!silent) setLoading(true)
    try {
      const data = await getRecurringTransactions()
      setRecurrings(data)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  React.useEffect(() => {
    function onFocus() { refetch(true) }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [])

  function openAdd() {
    setTarget(null)
    setSheetOpen(true)
  }

  // single entry point — clicking a row opens the same sheet, pre-filled and editable
  function openRow(r: SerializedRecurring) {
    setTarget(r)
    setSheetOpen(true)
  }

  function handleSheetOpenChange(open: boolean) {
    setSheetOpen(open)
    if (!open) setTarget(null)
  }

  // skip acts directly on the table row — no sheet involved
  async function handleSkip(r: SerializedRecurring) {
    try {
      const updated = await skipRecurringTransaction(r.id)
      setRecurrings(prev => prev.map(x => x.id === updated.id ? updated : x))
      toast.success(
        updated.isActive
          ? `Skipped — next due ${new Date(updated.nextDueAt).toLocaleDateString("en-SG", { day: "numeric", month: "short" })}`
          : "Skipped — recurring has now ended"
      )
    } catch (err: any) {
      toast.error(err?.message ?? "Failed to skip")
    }
  }

  return (
    <div className="flex flex-col gap-0.5">
      <div className="sticky top-0 z-20 bg-background flex items-center justify-between py-2 px-4 gap-3">
        <h1 className="text-xl font-bold text-primary">Recurring</h1>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>
          <Button size="lg" onClick={openAdd}>
            <Plus className="size-4" /> Add Recurring
          </Button>
        </div>
      </div>

      <div className="px-4 flex flex-col gap-4 pb-4">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.5fr] gap-3">
          <RecurringCashflowCard recurrings={recurrings} />
          <RecurringTimelineCard recurrings={recurrings} />
        </div>

        <RecurringDataTable
          recurrings={recurrings}
          loading={loading}
          onRowClick={openRow}
          onEdit={openRow}
          onPause={openRow}
          onResume={openRow}
          onDelete={openRow}
          onSkip={handleSkip}
        />
      </div>

      <RecurringManageSheet
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        editTarget={target}
        accounts={accounts}
        categories={categories}
        onSuccess={(r, mode) => {
          if (mode === "add") {
            setRecurrings(prev => [r, ...prev])
            toast.success("Recurring added")
          } else {
            setRecurrings(prev => prev.map(x => x.id === r.id ? r : x))
            setTarget(r)
            toast.success("Recurring updated")
          }
        }}
        onDeleted={(id) => {
          setRecurrings(prev => prev.filter(r => r.id !== id))
          setSheetOpen(false)
        }}
      />
    </div>
  )
}