"use client"

import * as React from "react"
import { Plus, SlidersVertical } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { WalletCarouselCard } from "@/src/components/accounts/WalletCarouselCard/WalletCarouselCard"
import { WalletOverviewCard } from "@/src/components/accounts/WalletOverviewCard/WalletOverviewCard"
import { WalletDetailsCard } from "@/src/components/accounts/WalletDetailsCard/WalletDetailsCard"
import { formatCurrency } from "@/src/constants/wallets"
import type { SerializedWallet } from "@/src/types/wallets"
import { deleteWallet, updateWallet } from "@/src/actions/wallets" // ← removed archiveWallet
import { WalletManageSheet } from "./WalletManageSheet/WalletManageSheet"

interface WalletsClientProps { initialWallets: SerializedWallet[] }

export function WalletsClient({ initialWallets }: WalletsClientProps) {
  const [wallets,        setWallets]        = React.useState<SerializedWallet[]>(initialWallets)
  const [selectedWallet, setSelectedWallet] = React.useState<SerializedWallet | null>(
    initialWallets.find(w => !w.isArchived) ?? null  // ← skip archived on initial select
  )
  const [manageOpen,  setManageOpen]  = React.useState(false)
  const [addOnOpen,   setAddOnOpen]   = React.useState(false)
  const [editTarget,  setEditTarget]  = React.useState<SerializedWallet | null>(null)

  // Only count active wallets in total balance
  const totalBalance = wallets
    .filter(w => !w.isArchived)
    .reduce((sum, w) => sum + Number(w.balance), 0)

  const activeWallets = wallets.filter(w => !w.isArchived)

  function handleEditWallet(wallet: SerializedWallet) {
    setAddOnOpen(false) // ← reset this
    setEditTarget(wallet)
    setManageOpen(true)
  }

  async function handleDeleteWallet(walletId: string) {
    await deleteWallet(walletId)
    setWallets(prev => prev.filter(w => w.id !== walletId))
    if (selectedWallet?.id === walletId) {
      setSelectedWallet(activeWallets.find(w => w.id !== walletId) ?? null)
    }
  }

  async function handleArchiveWallet(walletId: string) {
    const updated = await updateWallet(walletId, { isArchived: true }) // ← merged
    setWallets(prev => prev.map(w => w.id === walletId ? updated : w))
    if (selectedWallet?.id === walletId) {
      setSelectedWallet(activeWallets.find(w => w.id !== walletId) ?? null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-primary">Wallets</h1>
          <p className="text-sm text-muted-foreground">
            Total Balance:{" "}
            <span className="font-medium text-primary">{formatCurrency(totalBalance)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="lg" variant="outline" onClick={() => { setAddOnOpen(false); setManageOpen(true) }}>
            <SlidersVertical /> Manage Wallets
          </Button>
          <Button size="lg" onClick={() => { setAddOnOpen(true); setManageOpen(true) }}>
            <Plus /> Add Wallet
          </Button>
        </div>
      </div>

      {activeWallets.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-24 text-center text-muted-foreground">
          <p className="text-lg font-medium">No wallets yet</p>
          <p className="text-sm">Click "Manage Wallets" to add one.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <WalletCarouselCard
            wallets={activeWallets}          // ← only show active in carousel
            selectedId={selectedWallet?.id ?? ""}
            onSelect={setSelectedWallet}
          />

          {selectedWallet && (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-12 lg:col-span-6 [&>*]:h-full">
                  <WalletOverviewCard
                    wallet={selectedWallet}
                    onEditWallet={handleEditWallet}
                    onDeleteWallet={handleDeleteWallet}
                    onArchiveWallet={handleArchiveWallet}
                  />
                </div>
                <div className="col-span-12 lg:col-span-3 [&>*]:h-full">
                  <WalletDetailsCard wallet={selectedWallet} />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <WalletManageSheet
        open={manageOpen}
        onOpenChange={(open) => {
          setManageOpen(open)
          if (!open) setEditTarget(null)
        }}
        wallets={wallets}                   // ← pass ALL wallets so manage sheet sees archived
        onReorder={setWallets}
        onUpdate={(updated) => {
          setWallets(prev => prev.map(w => w.id === updated.id ? updated : w))
          // If wallet was just archived, deselect it from the carousel
          if (updated.isArchived && selectedWallet?.id === updated.id) {
            setSelectedWallet(activeWallets.find(w => w.id !== updated.id) ?? null)
          } else {
            setSelectedWallet(prev => prev?.id === updated.id ? updated : prev)
          }
        }}
        onAdd={(saved) => {
          setWallets(prev => [...prev, saved])
          setSelectedWallet(saved)
        }}
        defaultSelected={addOnOpen ? "add" : editTarget ?? null}
      />
    </div>
  )
}