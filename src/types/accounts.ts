// src/types/accounts.ts
import type {
  Account,
  AccountType,
  CardNetwork,
  BankAccountType,
  CardType,
} from "../../generated/prisma/client"

export type { AccountType, CardNetwork, CardType, BankAccountType }

import type { serializeAccount } from "@/src/lib/serializers"

export type SerializedAccount = ReturnType<typeof serializeAccount>

export type AccountWithRelations = Account

export type AccountFormData = {
  type:           AccountType | ""
  name:           string
  color:          string
  balance:        string
  // Bank fields
  bankName:       string
  accountType:    BankAccountType | ""
  accountNumber:  string
  // Card fields
  cardNetwork:    CardNetwork | ""
  lastFourDigits: string
  expiryMonth:    string
  expiryYear:     string
  cardholderName: string
  creditLimit:    string
  statementDay:   string
  paymentDueDay:  string
}

export interface AddAccountDialogProps {
  open:         boolean
  onOpenChange: (open: boolean) => void
  onAdd?:       (account: SerializedAccount) => void
}