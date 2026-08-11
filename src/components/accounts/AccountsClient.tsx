"use client"

import * as React from "react"
import { Plus, RefreshCw } from "lucide-react"
import { useRouter } from "next/navigation"
import { Button } from "@/src/components/ui/button"
import { AccountManageSheet } from "./ManageSheet/ManageSheet"
import { AccountGroupedList } from "./AccountList"
import { SummaryCard } from "./SummaryCard"
import { NetWorthChart } from "./NetworthChart"
import type { SerializedAccount } from "@/src/types/accounts"
import type { NetWorthResult } from "@/src/actions/analytics"

interface AccountsClientProps {
  initialAccounts:     SerializedAccount[]
  initialNetWorthData: NetWorthResult
}

export function AccountsClient({ initialAccounts, initialNetWorthData }: AccountsClientProps) {
  const router = useRouter()
  const [accounts,   setAccounts]   = React.useState<SerializedAccount[]>(initialAccounts)
  const [manageOpen, setManageOpen] = React.useState(false)
  const [addOnOpen,  setAddOnOpen]  = React.useState(false)
  const [editTarget, setEditTarget] = React.useState<SerializedAccount | null>(null)
  const [refreshing, setRefreshing] = React.useState(false)

  const activeAccounts = accounts.filter(a => !a.isArchived)

  function handleEditAccount(account: SerializedAccount) {
    setEditTarget(account)
    setAddOnOpen(false)
    setManageOpen(true)
  }

  function handleRefresh() {
    setRefreshing(true)
    router.refresh()
  }

  React.useEffect(() => {
    if (refreshing) setRefreshing(false)
  }, [initialAccounts, initialNetWorthData])

  return (
    <div className="flex flex-col gap-0.5">
      <div className="sticky top-0 z-20 bg-background flex items-center justify-between py-2 px-4">
        <h1 className="text-xl font-bold text-primary">Accounts</h1>
        <div className="flex items-center gap-2">
          <Button size="lg" variant="outline" onClick={handleRefresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? "w-4 h-4 animate-spin" : "w-4 h-4"} /> Refresh
          </Button>
          <Button size="lg" onClick={() => { setAddOnOpen(true); setManageOpen(true) }}>
            <Plus className="w-4 h-4" /> Add Account
          </Button>
        </div>
      </div>

      <div className="px-4">
        {activeAccounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 min-h-[90vh] text-center text-muted-foreground">
            <p className="text-lg font-medium">No accounts yet</p>
            <p className="text-sm">Click "Add Accounts" to add one.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <NetWorthChart initialData={initialNetWorthData} />

            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-12 lg:col-span-8">
                <AccountGroupedList
                  accounts={accounts}
                  onReorder={(reordered) => setAccounts(reordered)}
                  onSelect={(account) => router.push(`/accounts/${account.id}`)}
                />
              </div>
              <div className="col-span-12 lg:col-span-4">
                <div className="sticky top-[54px]">
                  <SummaryCard accounts={activeAccounts} />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <AccountManageSheet
        open={manageOpen}
        onOpenChange={(open) => { setManageOpen(open); if (!open) setEditTarget(null) }}
        onUpdate={(updated) => setAccounts(prev => prev.map(a => a.id === updated.id ? updated : a))}
        onAdd={(saved) => {
          setAccounts(prev => [...prev, saved])
          router.push(`/accounts/${saved.id}`)
        }}
        defaultSelected={addOnOpen ? "add" : editTarget ?? null}
      />
    </div>
  )
}