"use client"

import * as React from "react"
import { Check, Loader2, Trash2, X } from "lucide-react"
import { Sheet, SheetContent, SheetTitle } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "@/src/components/ui/scroll-area"
import { VisuallyHidden } from "@radix-ui/react-visually-hidden"
import { RecurringFormPanel } from "./FormPanel"
import type { SerializedRecurring } from "@/src/types/recurring"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"

interface RecurringManageSheetProps {
  open:          boolean
  onOpenChange:  (open: boolean) => void
  editTarget:    SerializedRecurring | null  // null = add mode
  accounts:      SerializedAccount[]
  categories:    Category[]
  onSuccess:     (r: SerializedRecurring, mode: "add" | "edit") => void
  onDeleted?:    (id: string) => void
}

export function RecurringManageSheet({
  open, onOpenChange, editTarget,
  accounts, categories, onSuccess, onDeleted,
}: RecurringManageSheetProps) {
  const mode       = editTarget ? "edit" : "add"
  const submitRef  = React.useRef<(() => void) | null>(null)
  const deleteRef  = React.useRef<(() => void) | null>(null)
  const [loading, setLoading] = React.useState(false)

  function handleClose() {
    if (loading) return
    onOpenChange(false)
  }

  function handleSuccess(r: SerializedRecurring) {
    onSuccess(r, mode)
    onOpenChange(false)
  }

  function handleDeleted(id: string) {
    onDeleted?.(id)
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[480px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
        showCloseButton={false}
      >
        <VisuallyHidden>
          <SheetTitle>
            {mode === "add" ? "Add recurring" : "Edit recurring"}
          </SheetTitle>
        </VisuallyHidden>

        {/* Header */}
        <div className="px-4 py-3 shrink-0 flex items-center justify-between border-b">
          <h2 className="text-sm font-semibold">
            {mode === "add" ? "Add recurring" : "Edit recurring"}
          </h2>
          <div className="flex items-center gap-1">
            {mode === "edit" && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => deleteRef.current?.()}
                disabled={loading}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="size-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              disabled={loading}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        {/* Body */}
        <ScrollArea className="flex-1 overflow-y-auto">
          <div className="p-4">
            <RecurringFormPanel
              key={editTarget?.id ?? "add"}
              mode={mode}
              recurring={editTarget ?? undefined}
              accounts={accounts}
              categories={categories}
              submitRef={submitRef}
              deleteRef={deleteRef}
              onSuccess={handleSuccess}
              onDeleted={handleDeleted}
              onLoadingChange={setLoading}
            />
          </div>
        </ScrollArea>

        {/* Footer */}
        <div className="border-t px-4 py-3 shrink-0 flex items-center justify-between gap-3 bg-background">
          <Button variant="outline" onClick={handleClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            onClick={() => submitRef.current?.()}
            disabled={loading}
            className="gap-1.5"
          >
            {loading
              ? <><Loader2 className="size-3.5 animate-spin" /> Saving…</>
              : <><Check className="size-3.5" /> {mode === "add" ? "Add recurring" : "Save changes"}</>
            }
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}