import { Card, CardHeader, CardContent } from "@/src/components/ui/card"
import { WalletIcon } from "@/src/components/accounts/WalletSharedComponents/WalletIcon"
import { WALLET_TYPE_LABELS } from "@/src/constants/wallets"
import { formatCurrency } from "@/src/constants/wallets"
import type { SerializedWallet } from "@/src/types/wallets"

interface WalletCardProps {
  wallet: SerializedWallet
  selected?: boolean
  onClick?: (wallet: SerializedWallet) => void
  className?: string
}

export function WalletCard({ wallet, selected = false, onClick, className }: WalletCardProps) {
  const color = wallet.color ?? "#6366f1"
  const balance = wallet.balance

  return (
    <Card
      onClick={() => onClick?.(wallet)}
      className={`relative overflow-hidden border text-white transition-all duration-200 p-0 gap-0 ${onClick ? "cursor-pointer" : ""} ${className ?? ""}`}
      style={{
        background: `linear-gradient(160deg, ${color}33 0%, ${color}1A 50%, ${color}40 100%)`,
        borderColor: selected ? `${color}80` : `${color}30`,
      }}
    >
      {/* Glow blob top-right */}
      <div
        className="absolute top-0 right-0 w-24 h-24 opacity-40 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at top right, ${color}cc 0%, transparent 70%)` }}
      />
      {/* Subtle bottom shimmer */}
      <div
        className="absolute bottom-0 left-0 w-full h-12 opacity-20 pointer-events-none"
        style={{ background: `linear-gradient(to top, ${color}66, transparent)` }}
      />

      <CardHeader className="relative p-4 pb-2">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center shrink-0">
            <WalletIcon type={wallet.type} color={wallet.color} size="sm" />
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-sm truncate text-foreground leading-tight">
              {wallet.name}
            </p>
            <p className="text-xs text-muted-foreground leading-tight">
              {WALLET_TYPE_LABELS[wallet.type]}
            </p>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative p-4 pt-3">
        <p className="text-sm text-muted-foreground">Balance</p>
        <p className={`text-3xl font-bold leading-tight ${balance < 0 ? "text-destructive" : "text-foreground"}`}>
          {formatCurrency(balance)}
        </p>
      </CardContent>
    </Card>
  )
}