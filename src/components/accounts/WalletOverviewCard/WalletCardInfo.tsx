import { TrendingUp } from "lucide-react"
import { Badge } from "@/src/components/ui/badge"
import { Progress } from "@/src/components/ui/progress"
import { WalletIcon } from "../WalletSharedComponents/WalletIcon"
import { WALLET_TYPE_LABELS, formatCurrency } from "@/src/constants/wallets"
import type { SerializedWallet } from "@/src/types/wallets"

interface WalletCardInfoProps {
  wallet: SerializedWallet
  balance: number
}

export function WalletCardInfo({ wallet, balance }: WalletCardInfoProps) {
  const isCredit      = wallet.type === "CREDIT_CARD"
  const creditLimit   = wallet.creditLimit ?? 0
  const amountOwed    = Math.abs(balance)
  const availableCredit = creditLimit - amountOwed
  const utilization   = creditLimit > 0 ? (amountOwed / creditLimit) * 100 : 0

  const utilizationColor =
    utilization >= 90 ? "text-red-400" :
    utilization >= 60 ? "text-amber-400" :
    "text-emerald-400"

  const progressColor =
    utilization >= 90 ? "bg-red-400" :
    utilization >= 60 ? "bg-amber-400" :
    "bg-emerald-400"

  return (
    <div className="flex flex-col justify-between p-6 flex-1 z-10">
      {/* Identity */}
      <div className="flex items-center gap-3">
        <WalletIcon type={wallet.type} color={wallet.color} size="md" />
        <div>
          <div className="flex items-center gap-2">
            <h2 className="truncate text-lg font-bold text-foreground">{wallet.name}</h2>
            <Badge variant="default" className="text-xs">
              {WALLET_TYPE_LABELS[wallet.type]}
            </Badge>
          </div>
          {wallet.detailType === "BANK" && wallet.accountNumber && (
            <p className="text-muted-foreground text-xs font-mono tracking-widest">
              {wallet.accountNumber}
            </p>
          )}
          {wallet.detailType === "CARD" && wallet.lastFourDigits && (
            <p className="text-muted-foreground text-xs font-mono tracking-widest">
              •••• •••• •••• {wallet.lastFourDigits}
            </p>
          )}
          {!wallet.detailType && (
            <p className="text-muted-foreground text-xs font-mono">{wallet.currency}</p>
          )}
        </div>
      </div>

      {/* Balance */}
      <div className="pt-4">
        {isCredit ? (
          <>
            <p className="text-muted-foreground text-sm mb-1">Amount Owed</p>
            <p className="text-4xl font-bold tracking-tight text-foreground">
              {formatCurrency(amountOwed)}
            </p>

            {creditLimit > 0 ? (
              <div className="mt-3 flex flex-col gap-1.5">
                <Progress
                  value={Math.min(utilization, 100)}
                  className="h-2 bg-white/10"
                  indicatorClassName={progressColor}
                />
                <div className="flex justify-between items-center">
                  <span className={`text-xs font-medium ${utilizationColor}`}>
                    {utilization.toFixed(1)}% used
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatCurrency(availableCredit)} available of {formatCurrency(creditLimit)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-muted-foreground text-xs mt-1">No credit limit set</p>
            )}
          </>
        ) : (
          <>
            <p className="text-muted-foreground text-sm mb-1">Current Balance</p>
            <p className="text-4xl font-bold tracking-tight text-foreground">
              {formatCurrency(balance)}
            </p>
          </>
        )}
      </div>
    </div>
  )
}