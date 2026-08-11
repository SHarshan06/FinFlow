"use client"

import { Loader2, Check } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "../../ui/scroll-area"
import type { SerializedAccount } from "@/src/types/accounts"
import { AccountFormPanel } from "./FormPanel"
import { useAccountManage } from "@/src/hooks/use-account-manage"

interface AccountManageSheetProps {
  open:            boolean
  onOpenChange:    (open: boolean) => void
  onUpdate:        (account: SerializedAccount) => void
  onAdd:           (account: SerializedAccount) => void
  defaultSelected?: "add" | SerializedAccount | null
}

export function AccountManageSheet({
  open, onOpenChange,
  onUpdate, onAdd, defaultSelected,
}: AccountManageSheetProps) {
  const {
    selected,
    loading, error,
    addLoading, setAddLoading,
    addValid, setAddValid,
    addSubmitRef,
    isAdd, isEdit,
    handleChange, handleSave,
    handleAdded, handleClose,
  } = useAccountManage({ open, defaultSelected, onUpdate, onAdd, onOpenChange })

  const title = isEdit ? "Edit Account" : "Add Account"
  const subtitle = isEdit
    ? `Editing — ${(selected as SerializedAccount).name}`
    : "Fill in the details for your new account"

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[400px] lg:!w-[480px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
      >
        {/* Header */}
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <SheetTitle className="text-base font-bold">{title}</SheetTitle>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </SheetHeader>

        {/* Body */}
        <div className="flex-1 min-h-0">
          <ScrollArea className="h-full">
            <div className="p-4">
              {isEdit ? (
                <AccountFormPanel
                  key={(selected as SerializedAccount).id}
                  mode="edit"
                  account={selected as SerializedAccount}
                  onChange={handleChange}
                  onLoadingChange={setAddLoading}
                  onValidChange={setAddValid}
                />
              ) : (
                <AccountFormPanel
                  key="add"
                  mode="add"
                  onAdd={handleAdded}
                  submitRef={addSubmitRef}
                  onLoadingChange={setAddLoading}
                  onValidChange={setAddValid}
                />
              )}
              {error && <p className="text-xs text-destructive text-center mt-4">{error}</p>}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        <div className="border-t px-4 py-3 shrink-0 flex items-center justify-between gap-3 bg-background">
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={loading}
          >
            Cancel
          </Button>

          {isEdit && (
            <Button onClick={handleSave} disabled={loading} className="gap-1.5">
              {loading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                : <><Check className="w-3.5 h-3.5" /> Save Changes</>}
            </Button>
          )}
          {isAdd && (
            <Button onClick={() => addSubmitRef.current?.()} disabled={addLoading || !addValid} className="gap-1.5">
              {addLoading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                : <><Check className="w-3.5 h-3.5" /> Add Account</>}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}