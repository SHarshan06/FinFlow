"use client"

import * as React from "react"
import { Plus, RefreshCw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/src/components/ui/button"
import { TransactionDataTable } from "./TransactionDataTable/TransactionDataTable"
import type { TransactionFilters, SerializedTransaction } from "@/src/types/transactions"
import { getTransactions, deleteTransaction } from "@/src/actions/transactions"
import { SerializedWallet } from "@/src/types/wallets"
import { Category } from "@/src/types/categories"
import { TransactionManageSheet } from "./TransactionManageSheet/TransactionManageSheet"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"

interface TransactionsClientProps {
  initialTransactions: SerializedTransaction[]
  wallets: SerializedWallet[]
  categories: Category[]
}

export function TransactionsClient({ initialTransactions, wallets, categories }: TransactionsClientProps) {
  const [transactions, setTransactions] = React.useState<SerializedTransaction[]>(initialTransactions)
  const [filters, setFilters]           = React.useState<TransactionFilters>({})
  const [loading, setLoading]           = React.useState(false)
  const [sheetOpen, setSheetOpen]       = React.useState(false)
  const [sheetTarget, setSheetTarget]   = React.useState<"add" | SerializedTransaction | null>(null)

  const recentMerchants = React.useMemo(() =>
    Array.from(
      new Set(
        transactions
          .map(t => t.name?.trim())
          .filter((n): n is string => !!n)
      )
    ).slice(0, 20),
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
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  function handleAdded(payload: AddedPayload) {
    if (payload.kind === "transaction") {
      setTransactions(prev => [payload.data, ...prev])
      toast.success("Transaction added")
    } else {
      const freq = payload.data.frequency.toLowerCase()
      toast.success("Recurring transaction scheduled", {
        description: `Repeats ${freq} starting ${new Date(payload.data.startDate).toLocaleDateString()}`,
      })
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary">Transactions</h1>
          {/* <p className="text-sm text-muted-foreground -mt-1">{transactions.length} transactions</p> */}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => refetch()} disabled={loading}>
            <RefreshCw className={loading ? "animate-spin" : ""} />
          </Button>
          <Button size="lg" onClick={openAdd}>
            <Plus /> Add Transaction
          </Button>
        </div>
      </div>

      <TransactionDataTable
        transactions={transactions}
        categories={categories}
        allWallets={wallets.map(w => ({ id: w.id, name: w.name }))}
        loading={loading}
        onDelete={handleDelete}
        onEdit={openEdit}
      />

      <TransactionManageSheet
        open={sheetOpen}
        onOpenChange={handleSheetOpenChange}
        transactions={transactions}
        wallets={wallets}
        categories={categories}
        recentMerchants={recentMerchants}
        onUpdate={updated => setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t))}
        onAdd={handleAdded}
        defaultSelected={sheetTarget}
      />
    </div>
  )
}