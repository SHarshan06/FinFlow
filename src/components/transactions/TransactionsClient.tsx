// src/components/transactions/TransactionsClient.tsx
"use client"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { Plus, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/src/components/ui/button"
import { TransactionDataTable } from "./DataTable/DataTable"
import type { TransactionFilters, SerializedTransaction } from "@/src/types/transactions"
import { getTransactions, deleteTransaction } from "@/src/actions/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import { TransactionManageSheet } from "./ManageSheet/ManageSheet"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import { cn } from "@/src/lib/utils"

interface TransactionsClientProps {
  initialTransactions: SerializedTransaction[]
  accounts: SerializedAccount[]
  categories: Category[]
}

export function TransactionsClient({ initialTransactions, accounts, categories }: TransactionsClientProps) {
  const searchParams = useSearchParams()
  const initialAccountId = searchParams.get("accountId")

  const [transactions, setTransactions] = React.useState<SerializedTransaction[]>(initialTransactions)
  const [filters, setFilters] = React.useState<TransactionFilters>({})
  const [loading, setLoading] = React.useState(false)
  const [sheetOpen, setSheetOpen] = React.useState(false)
  const [sheetTarget, setSheetTarget] = React.useState<"add" | SerializedTransaction | null>(null)
  const [globalFilter, setGlobalFilter] = React.useState("")

  const recentMerchants = React.useMemo(
    () => Array.from(new Set(
      transactions.map((t) => t.name?.trim()).filter((n): n is string => !!n)
    )).slice(0, 20),
    [transactions]
  )

  async function refetch(silent = false) {
    if (!silent) setLoading(true)
    try {
      const results = await getTransactions(filters)
      setTransactions(results)
    } finally {
      if (!silent) setLoading(false)
    }
  }

  React.useEffect(() => {
    function onFocus() { refetch(true) }
    window.addEventListener("focus", onFocus)
    return () => window.removeEventListener("focus", onFocus)
  }, [filters])

  function openAdd() {
    setSheetTarget("add")
    setSheetOpen(true)
  }

  function openEdit(tx: SerializedTransaction) {
    setSheetTarget(tx)
    setSheetOpen(true)
  }

  function handleSheetOpenChange(open: boolean) {
    setSheetOpen(open)
    if (!open) setSheetTarget(null)
  }

  async function handleDelete(id: string) {
    await deleteTransaction(id)
    setTransactions((prev) => prev.filter((t) => t.id !== id))
    toast.success("Transaction deleted")
    refetch(true)
  }

  function handleAdded(payload: AddedPayload) {
    if (payload.kind === "transaction") {
      setTransactions((prev) => [payload.data, ...prev])
      toast.success("Transaction added")
    } else {
      const freq = payload.data.frequency.toLowerCase()
      toast.success("Recurring transaction scheduled", {
        description: `Repeats ${freq} starting ${new Date(payload.data.startDate).toLocaleDateString()}`,
      })
    }
    refetch(true)
  }

  return (
    <div className="flex flex-col gap-0.5">
      <div className="sticky top-0 z-20 bg-background flex items-center justify-between py-2 px-4 gap-3">
        <h1 className="text-xl font-bold text-primary">Transactions</h1>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="lg" onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={cn("size-4", loading && "animate-spin")} /> Refresh
          </Button>

          <Button size="lg" onClick={openAdd}>
            <Plus className="size-4" /> Add Transaction
          </Button>
        </div>
      </div>

      <div className="px-4">
        <TransactionDataTable
          transactions={transactions}
          categories={categories}
          allAccounts={accounts}
          loading={loading}
          onEdit={openEdit}
          globalFilter={globalFilter}
          onGlobalFilter={setGlobalFilter}
          initialAccountId={initialAccountId ?? undefined}
        />
      </div>

      <TransactionManageSheet
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        transactions={transactions}
        accounts={accounts}
        categories={categories}
        recentMerchants={recentMerchants}
        onUpdate={(updated) => setTransactions((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))}
        onAdd={handleAdded}
        defaultSelected={sheetTarget}
        onDelete={handleDelete}
      />
    </div>
  )
}