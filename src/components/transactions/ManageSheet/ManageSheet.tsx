"use client"

import * as React from "react"
import { Loader2, Check, Trash2, ChevronDown, X } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "@/src/components/ui/scroll-area"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { cn } from "@/src/lib/utils"
import { TransactionFormPanel } from "./FormPanel"
import { useTransactionManage } from "@/src/hooks/use-transaction-manage"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import { useRouter } from "next/navigation"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"

interface TransactionManageSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transactions: SerializedTransaction[]
  accounts: SerializedAccount[]
  categories: Category[]
  onUpdate: (tx: SerializedTransaction) => void
  onAdd: (payload: AddedPayload) => void
  onDelete?: (id: string) => Promise<void>
  defaultSelected?: "add" | SerializedTransaction | null
  recentMerchants?: string[]
  /** Pre-filled recurring state when opening from the upcoming recurring panel */
  initialRecurring?: (RecurringUIData & { id: string }) | null
  /** Pre-select this account when opening in "add" mode, e.g. from an account's detail page */
  initialAccountId?: string
}

export function TransactionManageSheet({
  open, onOpenChange,
  accounts, categories,
  onUpdate, onAdd, onDelete, defaultSelected, recentMerchants,
  initialRecurring, initialAccountId,
}: TransactionManageSheetProps) {
  const router = useRouter()
  const [deleteLoading, setDeleteLoading] = React.useState(false)

  async function handleAddWithRefresh(payload: AddedPayload) {
    await onAdd(payload)
    router.refresh()
  }

  async function handleUpdateWithRefresh(tx: SerializedTransaction) {
    await onUpdate(tx)
    router.refresh()
  }

  async function handleDeleteWithRefresh(id: string) {
    if (!onDelete) return
    setDeleteLoading(true)
    try {
      await onDelete(id)
      router.refresh()
      handleClose()
    } finally {
      setDeleteLoading(false)
    }
  }

  const beforeSaveRef = React.useRef<(() => Promise<void>) | null>(null)

  const {
    selected, loading, error, addLoading, setAddLoading,
    setAddValid, addSubmitRef, isAdd, isEdit, submitted,  
    handleChange, handleSave, handleAdded, handleClose,
  } = useTransactionManage({
    open, defaultSelected,
    onUpdate: handleUpdateWithRefresh,
    onAdd: handleAddWithRefresh,
    onOpenChange,
  })

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[480px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
        showCloseButton={false}
      >
        <VisuallyHidden>
          <SheetTitle>Transaction Details</SheetTitle>
        </VisuallyHidden>
        {/* Status badge header with close and delete buttons — edit mode only */}
        {isEdit && (
          <div className="px-4 py-3 shrink-0 flex items-center justify-between border-b">
            <h2 className="text-sm font-semibold">View Transaction</h2>
            <div className="flex items-center gap-0.5">
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    if (confirm("Delete this transaction? This action cannot be undone.")) {
                      handleDeleteWithRefresh((selected as SerializedTransaction).id)
                    }
                  }}
                  disabled={deleteLoading || loading}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                  title="Delete transaction"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleClose}
                disabled={loading || addLoading || deleteLoading}
                className="text-muted-foreground hover:text-foreground"
                title="Close"
              >
                <X />
              </Button>
            </div>
          </div>
        )}

        {/* Header for add mode */}
        {isAdd && (
          <div className="px-4 py-3 shrink-0 flex items-center justify-between border-b">
            <h2 className="text-sm font-semibold">Add Transaction</h2>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              disabled={addLoading}
              className="text-muted-foreground hover:text-foreground"
              title="Close"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4L4 12M4 4l8 8" />
              </svg>
            </Button>
          </div>
        )}

        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="p-4">
            <TransactionFormPanel
              mode={isEdit ? "edit" : "add"}
              transaction={isEdit ? (selected as SerializedTransaction) : undefined}
              accounts={accounts}
              categories={categories}
              recentMerchants={recentMerchants}
              onChange={handleChange}
              onAdd={handleAdded}
              submitted={submitted}
              submitRef={addSubmitRef}
              onLoadingChange={setAddLoading}
              onValidChange={setAddValid}
              initialRecurring={initialRecurring}
              beforeSaveRef={beforeSaveRef}
              initialAccountId={initialAccountId}
            />
            {error && <p className="text-xs text-destructive text-center mt-4">{error}</p>}
          </div>
        </ScrollArea>

        <div className="border-t px-4 py-3 shrink-0 flex items-center justify-between gap-3 bg-background">
          <Button variant="outline" onClick={handleClose} disabled={loading || addLoading || deleteLoading}>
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
            <Button onClick={() => addSubmitRef.current?.()} disabled={addLoading} className="gap-1.5">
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