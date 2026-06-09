"use client"

import { ChevronLeft, GripVertical, Loader2, Check } from "lucide-react"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/src/components/ui/sheet"
import { Button } from "@/src/components/ui/button"
import { ScrollArea } from "../../ui/scroll-area"
import type { SerializedWallet } from "@/src/types/wallets"
import { WalletSidebarList } from "./WalletSidebarList"
import { WalletFormPanel } from "./WalletFormPanel"
import { useWalletManage } from "@/src/hooks/use-wallet-manage"

interface WalletManageSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  wallets: SerializedWallet[]
  onReorder: (wallets: SerializedWallet[]) => void
  onUpdate: (wallet: SerializedWallet) => void
  onAdd: (wallet: SerializedWallet) => void
  defaultSelected?: "add" | SerializedWallet | null
}

export function WalletManageSheet({
  open, onOpenChange, wallets,
  onReorder, onUpdate, onAdd, defaultSelected,
}: WalletManageSheetProps) {
  const {
    list, selected, setSelected,
    loading, error,
    addLoading, setAddLoading,
    addValid, setAddValid,
    addSubmitRef,
    isAdd, isEdit,
    handleDragStart, handleDragOver, handleDragEnd,
    handleChange, handleSave,
    handleAdded, handleClose,
  } = useWalletManage({ wallets, open, defaultSelected, onReorder, onUpdate, onAdd, onOpenChange })

  const title = isEdit ? "Edit Wallet" : isAdd ? "Add Wallet" : "Manage Wallets"
  const subtitle = isEdit
    ? `Editing — ${(selected as SerializedWallet).name}`
    : isAdd
    ? "Fill in the details for your new wallet"
    : "Drag to reorder · Click to edit"

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent
        side="right"
        className="!w-full sm:!w-[420px] lg:!w-[650px] 2xl:!w-[750px] !max-w-none p-0 flex flex-col gap-0 overflow-hidden"
      >
        {/* Header */}
        <SheetHeader className="px-6 py-4 border-b shrink-0">
          <SheetTitle className="text-base font-bold">{title}</SheetTitle>
          <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>
        </SheetHeader>

        {/* Body */}
        <div className="sidebar flex flex-1 overflow-hidden">
          <WalletSidebarList
            wallets={list}
            selectedId={isEdit ? (selected as SerializedWallet).id : null}
            onSelect={setSelected}
            onAddWallet={() => setSelected("add")}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          />

          <div className="flex-1 min-h-0">
            {isEdit || isAdd ? (
              <ScrollArea className="h-full">
                <div className="p-4">
                  {isEdit ? (
                    <WalletFormPanel
                      key={(selected as SerializedWallet).id} // ← unique per wallet
                      mode="edit"
                      wallet={selected as SerializedWallet}
                      onChange={handleChange}
                      onLoadingChange={setAddLoading}
                      onValidChange={setAddValid}
                    />
                  ) : (
                    <WalletFormPanel
                      key="add" // ← distinct from any wallet id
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
            ) : (
              <div className="h-full p-4 flex flex-col items-center justify-center gap-3 text-center text-muted-foreground">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                  <GripVertical className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium">Select a wallet to edit</p>
                <p className="text-xs">Drag items on the left to reorder</p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-3 shrink-0 flex items-center justify-between gap-3 bg-background">
          <Button
            variant="outline"
            size="lg"
            onClick={(isEdit || isAdd) ? () => setSelected(null) : handleClose}
            disabled={loading}
            className="text-muted-foreground gap-1.5"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            {(isEdit || isAdd) ? "Back" : "Close"}
          </Button>

          {isEdit && (
            <Button size="lg" onClick={handleSave} disabled={loading} className="gap-1.5">
              {loading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                : <><Check className="w-3.5 h-3.5" /> Save Changes</>}
            </Button>
          )}
          {isAdd && (
            <Button size="lg" onClick={() => addSubmitRef.current?.()} disabled={addLoading || !addValid} className="gap-1.5">
              {addLoading
                ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Saving...</>
                : <><Check className="w-3.5 h-3.5" /> Add Wallet</>}
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}