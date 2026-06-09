import { CreditCard, Landmark, LucideProps, PiggyBank, Smartphone, TrendingUp, Wallet } from "lucide-react"
import type { WalletType } from "@/src/types/wallets"

interface WalletIconProps {
  type: WalletType
  color: string | null  // ← accept null
  size?: "xs" | "sm" | "md" | "lg"
}

const sizeMap = {
  xs: { wrapper: "w-9 h-9",   icon: "w-4 h-4" },
  sm: { wrapper: "w-10 h-10", icon: "w-5 h-5" },
  md: { wrapper: "w-12 h-12", icon: "w-6 h-6" },
  lg: { wrapper: "w-14 h-14", icon: "w-7 h-7" },
}

const iconMap: Record<WalletType, React.ComponentType<LucideProps>> = {
  CASH:        Wallet,
  BANK:        Landmark,
  CREDIT_CARD: CreditCard,
  DEBIT_CARD:  CreditCard,
  E_WALLET:      Smartphone,
  INVESTMENT:  TrendingUp,
  SAVINGS:     PiggyBank,
}

export function WalletIcon({ type, color, size = "md" }: WalletIconProps) {
  const { wrapper, icon } = sizeMap[size]
  const Icon = iconMap[type] ?? Wallet

  return (
    <div
      className={`flex items-center justify-center ${wrapper} rounded-lg`}
      style={{ backgroundColor: color ?? "#6b7280" }}  // ← fallback gray
    >
      <Icon className={`${icon} text-white`} />
    </div>
  )
}