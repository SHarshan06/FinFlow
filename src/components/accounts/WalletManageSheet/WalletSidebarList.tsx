"use client"

import * as React from "react"
import { ChevronRight, GripVertical, Plus } from "lucide-react"
import { cn } from "@/src/lib/utils"
import { WALLET_TYPE_LABELS } from "@/src/constants/wallets"
import type { SerializedWallet } from "@/src/types/wallets"
import { WalletIcon } from "@/src/components/accounts/WalletSharedComponents/WalletIcon"
import { Button } from "../../ui/button"
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs"

type WalletFilter = "all" | "active" | "archived"

interface WalletSidebarListProps {
  wallets: SerializedWallet[]
  selectedId: string | null
  onSelect: (wallet: SerializedWallet) => void
  onAddWallet: () => void
  onDragStart: (index: number) => void
  onDragOver: (e: React.DragEvent, index: number) => void
  onDragEnd: () => void
}

export function WalletSidebarList({
  wallets, selectedId,
  onSelect, onAddWallet,
  onDragStart, onDragOver, onDragEnd,
}: WalletSidebarListProps) {
  const [filter, setFilter] = React.useState<WalletFilter>("all")

  const filteredWallets = wallets
    .map((w, originalIndex) => ({ wallet: w, originalIndex }))
    .filter(({ wallet: w }) => {
      if (filter === "active")   return !w.isArchived
      if (filter === "archived") return  w.isArchived
      return true
    })

  return (
    <div className="w-70 shrink-0 border-r bg-muted/20 flex flex-col overflow-hidden p-4">
      <div className="flex justify-between items-center pb-4">
        <div>
          <p className="text-sm font-semibold">My Wallet</p>
          <p className="text-xs text-muted-foreground mt-0.5">Drag the wallet to reorder.</p>
        </div>
        <Button onClick={onAddWallet} size="icon-lg" className="rounded-md">
          <Plus />
        </Button>
      </div>

      <Tabs value={filter} onValueChange={(v) => setFilter(v as WalletFilter)} className="mb-3">
        <TabsList className="w-full">
          <TabsTrigger value="all"      className="flex-1">All</TabsTrigger>
          <TabsTrigger value="active"   className="flex-1">Active</TabsTrigger>
          <TabsTrigger value="archived" className="flex-1">Archived</TabsTrigger>
        </TabsList>
      </Tabs>

      <div className="flex-1 overflow-y-auto">
        {filteredWallets.length === 0 && (
          <p className="text-xs text-muted-foreground text-center mt-6">
            No {filter === "all" ? "" : filter} wallets.
          </p>
        )}
        {filteredWallets.map(({ wallet, originalIndex }) => {
          const active = selectedId === wallet.id
          const color  = wallet.color ?? "#6b7280"

          return (
            <div
              key={wallet.id}
              draggable
              onDragStart={() => onDragStart(originalIndex)}
              onDragOver={(e) => onDragOver(e, originalIndex)}
              onDragEnd={onDragEnd}
              onClick={() => onSelect(wallet)}
              className={cn(
                "group relative flex items-center gap-2 p-2.5 mb-1 cursor-pointer transition-colors rounded-sm",
                active ? "bg-primary/8 border-l-2 border-primary" : "hover:bg-muted/60",
                wallet.isArchived && "opacity-60"
              )}
            >
              <GripVertical className="w-3.5 h-3.5 text-muted-foreground/40 group-hover:text-muted-foreground shrink-0 cursor-grab" />
              <WalletIcon type={wallet.type} color={color} size="xs" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold truncate leading-tight mb-0.5">{wallet.name}</p>
                <p className="text-[10px] text-muted-foreground leading-tight">
                  {WALLET_TYPE_LABELS[wallet.type]}
                </p>
              </div>
              <ChevronRight className="w-3 h-3 text-muted-foreground/40 shrink-0" />
            </div>
          )
        })}
      </div>

      <Button onClick={onAddWallet} size="lg" className="rounded-md">
        <Plus />
        Add Wallet
      </Button>
    </div>
  )
}