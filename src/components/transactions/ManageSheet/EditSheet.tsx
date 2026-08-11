"use client"

import * as React from "react"
import { Loader2, Check, Trash2 } from "lucide-react"
import { format } from "date-fns"
import { Sheet, SheetContent } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "@/src/components/ui/scroll-area"
import { TransactionFormPanel } from "./FormPanel"
import { useTransactionManage } from "@/src/hooks/use-transaction-manage"
import { useRouter } from "next/navigation"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import type { Tag } from "@/generated/prisma/client"

interface EditTransactionSheetProps {
  open:             boolean
  onOpenChange:     (open: boolean) => void
  transaction:      SerializedTransaction
  accounts:         SerializedAccount[]
  categories:       Category[]
  tags?:            Tag[]
  recentMerchants?: string[]
  onUpdate:         (tx: SerializedTransaction) => void
  onDelete?:        (id: string) => void
  initialRecurring?: (RecurringUIData & { id: string }) | null
}

export function EditTransactionSheet({
  open, onOpenChange,
  transaction,
  accounts, categories, tags = [],
  recentMerchants,
  onUpdate, onDelete,
  initialRecurring,
}: EditTransactionSheetProps) {
  const router = useRouter()

  async function handleUpdateWithRefresh(tx: SerializedTransaction) {
    await onUpdate(tx)
    router.refresh()
  }

  const beforeSaveRef = React.useRef<(() => Promise<void>) | null>(null)

  const {
    loading, error,
    handleChange, handleSave, handleClose,
  } = useTransactionManage({
    open,
    defaultSelected: transaction,
    onUpdate: handleUpdateWithRefresh,
    onAdd: async () => {},
    onOpenChange,
  })

  const displayName = transaction.name || "Transaction"
  const displayDate = transaction.date
    ? format(new Date(transaction.date), "MMM d, yyyy")
    : ""

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[460px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
      >
        {/* Minimal header — merchant name + date, no generic title */}
        <div className="px-5 py-3.5 border-b shrink-0 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">{displayName}</p>
            {displayDate && (
              <p className="text-xs text-muted-foreground mt-0.5">{displayDate}</p>
            )}
          </div>
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(transaction.id)}
              className="text-muted-foreground hover:text-destructive transition-colors p-1 rounded-md hover:bg-destructive/10"
              aria-label="Delete transaction"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* FormPanel in edit mode → renders TransactionViewFields internally */}
        <ScrollArea className="flex-1 overflow-y-auto">
          <TransactionFormPanel
            mode="edit"
            transaction={transaction}
            accounts={accounts}
            categories={categories}
            tags={tags}
            recentMerchants={recentMerchants}
            onChange={handleChange}
            initialRecurring={initialRecurring}
            beforeSaveRef={beforeSaveRef}
          />
          {error && (
            <p className="text-xs text-destructive text-center px-5 pb-4">{error}</p>
          )}
        </ScrollArea>

        {/* Footer */}
        <div className="border-t px-5 py-3 shrink-0 flex items-center justify-end gap-2 bg-background">
          <Button variant="outline" size="sm" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={async () => {
              if (beforeSaveRef.current) await beforeSaveRef.current()
              handleSave()
            }}
            disabled={loading}
            className="gap-1.5 min-w-[130px]"
          >
            {loading
              ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Saving…</>
              : <><Check className="w-3.5 h-3.5" />Save changes</>}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}