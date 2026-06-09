import type {
  Wallet,
  WalletType,
  CardNetwork,
  BankAccountType,
  CardType,
} from "../../generated/prisma/client"

export type { WalletType, CardNetwork, CardType, BankAccountType }

import type { serializeWallet } from "@/src/lib/serializers"

export type SerializedWallet = ReturnType<typeof serializeWallet>

// WalletDetail is merged into Wallet — no separate relation type needed
export type WalletWithRelations = Wallet

export type WalletFormData = {
  type: WalletType | ""
  name: string
  currency: string
  color: string
  balance: string
  // Bank fields
  bankName: string
  accountType: BankAccountType | ""
  accountNumber: string
  // Card fields
  cardNetwork: CardNetwork | ""
  lastFourDigits: string
  expiryMonth: string
  expiryYear: string
  cardholderName: string
  creditLimit: string
  statementDay: string
  paymentDueDay: string
}

export interface AddWalletDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAdd?: (wallet: SerializedWallet) => void
}