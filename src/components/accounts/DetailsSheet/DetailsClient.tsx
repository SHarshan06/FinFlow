"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, ChevronDown, MoreVertical, Plus } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import {
  DropdownMenu, DropdownMenuTrigger, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuSeparator,
} from "@/src/components/ui/dropdown-menu"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/src/components/ui/alert-dialog"
import { AccountBalanceChart } from "./BalanceChart"
import { AccountDetailsCard } from "./DetailsCard"
import { SpendingBreakdown } from "./SpendingBreakdown"
import { RecentTransactions } from "./RecentTransactions"
import { AccountManageSheet } from "../ManageSheet/ManageSheet"
import { TransactionManageSheet } from "@/src/components/transactions/ManageSheet/ManageSheet"
import { getAccountBalanceDailyHistory, getSpendingBreakdown } from "@/src/actions/analytics"
import { getTransactions } from "@/src/actions/transactions"
import { deleteAccount, updateAccount } from "@/src/actions/accounts"
import { toast } from "sonner"
import type { SerializedAccount } from "@/src/types/accounts"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { AccountBalanceDailyResult, SpendingBreakdownResult } from "@/src/actions/analytics"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import type { Category } from "@/src/types/categories"
import { AccountOverviewCard } from "./OverviewCard"
import { AccountBalanceStatCards } from "./BalanceStats"

interface AccountDetailsPageClientProps {
  account:                  SerializedAccount
  allAccounts:              SerializedAccount[]
  categories:               Category[]
  initialBalanceHistory:    AccountBalanceDailyResult
  initialSpendingBreakdown: SpendingBreakdownResult
}

export function AccountDetailsPageClient({
  account: initialAccount, allAccounts, categories = [], initialBalanceHistory, initialSpendingBreakdown,
}: AccountDetailsPageClientProps) {
  const router = useRouter()

  const [account, setAccount] = React.useState(initialAccount)
  const [range, setRange] = React.useState<"1m" | "3m" | "6m" | "1y" | "all">("1m")
  const [balancePoints,  setBalancePoints]  = React.useState(initialBalanceHistory.points)
  const [balanceStats,   setBalanceStats]   = React.useState(initialBalanceHistory.stats)
  const [balanceLoading, setBalanceLoading] = React.useState(false)
  const [spending,       setSpending]       = React.useState(initialSpendingBreakdown.categories)
  const [spendTotal,     setSpendTotal]     = React.useState(initialSpendingBreakdown.total)
  const [spendLoading,   setSpendLoading]   = React.useState(false)
  const [transactions,   setTransactions]   = React.useState<SerializedTransaction[]>([])
  const [txLoading,      setTxLoading]      = React.useState(true)

  const [manageOpen, setManageOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [archiving,  setArchiving]  = React.useState(false)
  const [deleting,   setDeleting]   = React.useState(false)
  const [addTxOpen,  setAddTxOpen]  = React.useState(false)

  const otherAccounts = allAccounts.filter(a => a.id !== account.id && !a.isArchived)

  React.useEffect(() => {
    // Reset account state when navigating between accounts via the switcher
    setAccount(initialAccount)
  }, [initialAccount.id])

  React.useEffect(() => {
    if (range === "1m") {
      setBalancePoints(initialBalanceHistory.points)
      setBalanceStats(initialBalanceHistory.stats)
      return
    }
    let cancelled = false
    setBalanceLoading(true)
    getAccountBalanceDailyHistory(account.id, range)
      .then(d => {
        if (!cancelled) {
          setBalancePoints(d.points)
          setBalanceStats(d.stats)
          setBalanceLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setBalanceLoading(false) })
    return () => { cancelled = true }
  }, [account.id, range, initialBalanceHistory])

  React.useEffect(() => {
    if (range === "1m") {
      setSpending(initialSpendingBreakdown.categories)
      setSpendTotal(initialSpendingBreakdown.total)
      return
    }
    let cancelled = false
    setSpendLoading(true)
    getSpendingBreakdown(range, account.id)
      .then(r => {
        if (!cancelled) {
          setSpending(r.categories)
          setSpendTotal(r.total)
          setSpendLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setSpendLoading(false) })
    return () => { cancelled = true }
  }, [account.id, range, initialSpendingBreakdown])

  React.useEffect(() => {
    let cancelled = false
    setTxLoading(true)
    getTransactions({ accountId: account.id })
      .then(data => { if (!cancelled) { setTransactions(data); setTxLoading(false) } })
      .catch(() => { if (!cancelled) setTxLoading(false) })
    return () => { cancelled = true }
  }, [account.id])

  async function handleArchiveToggle() {
    setArchiving(true)
    try {
      const updated = await updateAccount(account.id, { isArchived: !account.isArchived })
      setAccount(updated)
      toast.success(updated.isArchived ? "Account archived" : "Account unarchived")
    } catch {
      toast.error("Failed to update account")
    } finally {
      setArchiving(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      await deleteAccount(account.id)
      toast.success("Account deleted")
      router.push("/accounts")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete account")
      setDeleting(false)
      setDeleteOpen(false)
    }
  }

  function handleTransactionAdded(payload: AddedPayload) {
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
    <div className="flex flex-col gap-0.5">
      <div className="sticky top-0 z-20 bg-background flex items-center justify-between gap-2 py-2 px-3 sm:px-4">
        {/* Breadcrumb — account name itself is the switcher trigger */}
        <div className="flex items-center gap-1 sm:gap-1.5 text-sm min-w-0">
          <button
            onClick={() => router.push("/accounts")}
            className="shrink-0 text-base sm:text-xl font-bold text-primary"
          >
            Accounts
          </button>
          <ChevronRight className="size-3 sm:size-3.5 text-primary shrink-0" />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-1 min-w-0 text-base sm:text-xl font-bold text-primary">
                <span className="truncate max-w-[40vw] sm:max-w-none">{account.name}</span>
                <ChevronDown className="size-3 sm:size-3.5 text-muted-foreground shrink-0" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {otherAccounts.length === 0 ? (
                <div className="px-2 py-1.5 text-xs text-muted-foreground">No other accounts</div>
              ) : (
                otherAccounts.map(a => (
                  <DropdownMenuItem
                    key={a.id}
                    onClick={() => router.push(`/accounts/${a.id}`)}
                    className="gap-2"
                  >
                    <span className="truncate">{a.name}</span>
                  </DropdownMenuItem>
                ))
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {/* Edit/Archive/Delete menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="lg" disabled={archiving} className="shrink-0">
                <span className="hidden sm:inline">More Actions</span>
                <MoreVertical className="size-4 sm:hidden" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setManageOpen(true)}>
                Edit Account
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleArchiveToggle} disabled={archiving}>
                {account.isArchived ? "Unarchive Account" : "Archive Account"}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setDeleteOpen(true)}
                className="text-destructive focus:text-destructive"
              >
                Delete Account
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button size="lg" onClick={() => setAddTxOpen(true)}>
            <Plus className="size-4" />
            <span className="hidden sm:inline">Add Transaction</span>
          </Button>
        </div>
      </div>

      <div className="px-3 sm:px-4 flex flex-col gap-3 sm:gap-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-4">
            <AccountOverviewCard
              account={account}
            />
          </div>
          <div className="md:col-span-8">
            <AccountBalanceStatCards
              stats={balanceStats}
              loading={balanceLoading}
              isLiability={account.isLiability}
              range={range}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:gap-4">
          <div>
            <AccountBalanceChart
              data={balancePoints}
              loading={balanceLoading}
              range={range}
              onRangeChange={setRange}
              isLiability={account.isLiability}
              accountCreatedAt={new Date(account.createdAt).toISOString()}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-3">
            <AccountDetailsCard account={account} />
          </div>
          <div className="md:col-span-4">
            <SpendingBreakdown
              data={spending}
              range={range}
              total={spendTotal}
              loading={spendLoading}
              isLoan={account.type === "LOAN"}
            />
          </div>
          <div className="md:col-span-5">
            <RecentTransactions
              transactions={transactions}
              loading={txLoading}
              accountId={account.id}
              accountType={account.type}
              range={range}
              onViewAll={() => router.push(`/transactions?accountId=${account.id}`)}
            />
          </div>
        </div>
      </div>

      <AccountManageSheet
        open={manageOpen}
        onOpenChange={setManageOpen}
        onUpdate={(updated) => setAccount(updated)}
        onAdd={() => {}}
        defaultSelected={account}
      />

      <TransactionManageSheet
        open={addTxOpen}
        onOpenChange={setAddTxOpen}
        transactions={transactions}
        accounts={allAccounts}
        categories={categories}
        onUpdate={(updated) => setTransactions(prev => prev.map(t => t.id === updated.id ? updated : t))}
        onAdd={handleTransactionAdded}
        defaultSelected="add"
        initialAccountId={account.id}
      />

      <AlertDialog open={deleteOpen} onOpenChange={(o) => !deleting && setDeleteOpen(o)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{account.name}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This can't be undone. Accounts with existing transactions or active recurring
              entries can't be deleted — archive it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}