import { CreditCard, Landmark, LucideProps, PiggyBank, Smartphone, TrendingUp, Wallet, HandCoins, Banknote } from "lucide-react"
import type { AccountType } from "@/src/types/accounts"

interface AccountIconProps {
  type: AccountType
  color: string | null
  size?: "xxs" | "xs" | "sm" | "md" | "lg"
  plain?: boolean
}


const sizeMap = {
  xxs: { wrapper: "w-6 h-6",   icon: "w-3.5 h-3.5" },
  xs:  { wrapper: "w-8 h-8",   icon: "w-4 h-4" },
  sm:  { wrapper: "w-10 h-10", icon: "w-5 h-5" },
  md:  { wrapper: "w-12 h-12", icon: "w-6 h-6" },
  lg:  { wrapper: "w-14 h-14", icon: "w-7 h-7" },
}

const iconMap: Record<AccountType, React.ComponentType<LucideProps>> = {
  CASH:        Banknote,
  BANK:        Landmark,
  CREDIT_CARD: CreditCard,
  DEBIT_CARD:  CreditCard,
  E_WALLET:    Smartphone,
  INVESTMENT:  TrendingUp,
  SAVINGS:     PiggyBank,
  LOAN:        HandCoins,
  OTHER:       Wallet,
}

export function AccountIcon({ type, color, size = "md", plain = false }: AccountIconProps) {
  const { wrapper, icon } = sizeMap[size]
  const Icon = iconMap[type] ?? Wallet
  const c = color ?? "#6b7280"

  if (plain) {
    return (
      <div className={`flex items-center justify-center shrink-0`}>
        <Icon className={`${icon} text-muted-foreground`} />
      </div>
    )
  }

  return (
    <div
      className={`flex items-center justify-center ${wrapper} rounded-full shrink-0`}
      style={{ backgroundColor: c, color: "white" }}
    >
      <Icon className={icon} />
    </div>
  )
}