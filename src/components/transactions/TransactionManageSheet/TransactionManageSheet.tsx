"use client"

import * as React from "react"
import { Loader2, Check } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "@/src/components/ui/scroll-area"
import { TransactionFormPanel } from "./TransactionFormPanel"
import { useTransactionManage } from "@/src/hooks/use-transaction-manage"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { SerializedWallet } from "@/src/types/wallets"
import { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import { useRouter } from "next/navigation"

interface TransactionManageSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transactions: SerializedTransaction[]
  wallets: SerializedWallet[]
  categories: Category[]
  onUpdate: (tx: SerializedTransaction) => void
  onAdd: (payload: AddedPayload) => void
  defaultSelected?: "add" | SerializedTransaction | null
  recentMerchants?: string[]
  /** Pre-filled recurring state when opening from the upcoming recurring panel */
  initialRecurring?: (RecurringUIData & { id: string }) | null
}

export function TransactionManageSheet({
  open, onOpenChange,
  wallets, categories,
  onUpdate, onAdd, defaultSelected, recentMerchants,
  initialRecurring,
}: TransactionManageSheetProps) {
  const router = useRouter()

  async function handleAddWithRefresh(payload: AddedPayload) {
    await onAdd(payload)
    router.refresh()
  }

  async function handleUpdateWithRefresh(tx: SerializedTransaction) {
    await onUpdate(tx)
    router.refresh()
  }

  const beforeSaveRef = React.useRef<(() => Promise<void>) | null>(null)

  const {
    selected, loading, error, addLoading, setAddLoading,
    addValid, setAddValid, addSubmitRef, isAdd, isEdit,
    handleChange, handleSave, handleAdded, handleClose,
  } = useTransactionManage({
    open, defaultSelected,
    onUpdate: handleUpdateWithRefresh,
    onAdd: handleAddWithRefresh,
    onOpenChange,
  })

  const title    = isEdit ? "Edit Transaction"                   : "Add Transaction"
  const subtitle = isEdit ? "Edit income, expenses or transfers" : "Add income, expenses or transfers"

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[360px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
      >
        <SheetHeader className="p-4 border-b shrink-0">
          <SheetTitle className="text-base font-bold">{title}</SheetTitle>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </SheetHeader>

        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="p-4">
            <TransactionFormPanel
              mode={isEdit ? "edit" : "add"}
              transaction={isEdit ? (selected as SerializedTransaction) : undefined}
              wallets={wallets}
              categories={categories}
              recentMerchants={recentMerchants}
              onChange={handleChange}
              onAdd={handleAdded}
              submitRef={addSubmitRef}
              onLoadingChange={setAddLoading}
              onValidChange={setAddValid}
              initialRecurring={initialRecurring}
              beforeSaveRef={beforeSaveRef}
            />
            {error && <p className="text-xs text-destructive text-center mt-4">{error}</p>}
          </div>
        </ScrollArea>

        <div className="border-t px-6 py-3 shrink-0 flex items-center justify-between gap-3 bg-background">
          <Button variant="outline" onClick={handleClose} disabled={loading || addLoading}>
            Cancel
          </Button>

          {isEdit && (
            <Button
              onClick={async () => {
                if (beforeSaveRef.current) await beforeSaveRef.current()
                handleSave()
              }}
              disabled={loading}
              className="gap-1.5"
            >
              {loading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                : <><Check className="w-3.5 h-3.5" /> Save Changes</>}
            </Button>
          )}

          {isAdd && (
            <Button onClick={() => addSubmitRef.current?.()} disabled={addLoading || !addValid} className="gap-1.5">
              {addLoading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Adding...</>
                : <><Check className="w-3.5 h-3.5" /> Add Transaction</>}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}