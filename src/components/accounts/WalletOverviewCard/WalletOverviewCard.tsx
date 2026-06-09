"use client"

import { Card, CardContent } from "@/src/components/ui/card"
import { WalletCardInfo } from "./WalletCardInfo"
import { WalletSparklineChart } from "./WalletSparklineChart"
import { WalletActionBar } from "./WalletActionBar"
import type { SerializedWallet } from "@/src/types/wallets"

interface WalletOverviewCardProps {
  wallet: SerializedWallet
  onEditWallet: (wallet: SerializedWallet) => void
  onDeleteWallet: (walletId: string) => void
  onArchiveWallet: (walletId: string) => void
}

export function WalletOverviewCard({ wallet, onEditWallet, onArchiveWallet, onDeleteWallet }: WalletOverviewCardProps) {
  const walletColor = wallet.color ?? "#6b7280"
  const balance = Number(wallet.balance)

  return (
    <div className="flex flex-col gap-4">
      <Card
        className="relative overflow-hidden border text-white p-0 gap-0"
        style={{
          background: `linear-gradient(160deg, ${walletColor}33 0%, ${walletColor}1A 50%, ${walletColor}40 100%)`,
          borderColor: `${walletColor}80`,
        }}
      >
        {/* Glow blobs — too simple to extract */}
        <div
          className="absolute top-0 right-0 w-96 h-40 opacity-50 pointer-events-none"
          style={{ background: `radial-gradient(ellipse at top right, ${walletColor}99 0%, transparent 70%)` }}
        />
        <div
          className="absolute bottom-0 left-0 w-64 h-32 opacity-30 pointer-events-none"
          style={{ background: `radial-gradient(ellipse at bottom left, ${walletColor}77 0%, transparent 70%)` }}
        />

        <CardContent className="relative p-0">
          <div className="flex items-stretch min-h-[180px]">
            <WalletCardInfo wallet={wallet} balance={balance} />
            <WalletSparklineChart 
							walletId={wallet.id} 
							color={walletColor} 
							wallet={wallet} 
							onEdit={onEditWallet}   
							onDelete={onDeleteWallet}
  						onArchive={onArchiveWallet}
						/>
          </div>
        </CardContent>
      </Card>

      <WalletActionBar />
    </div>
  )
}