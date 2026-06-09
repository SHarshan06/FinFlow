// src/types/transactions.ts
import type { SerializedWallet, WalletWithRelations } from "./wallets"
import type {
  Transaction,
  TransactionType,
  RecurringTransaction,
} from "../../generated/prisma/client"
import type { CategoryWithParent } from "./categories"
import type { serializeTransaction } from "@/src/lib/serializers"

export type { Transaction, TransactionType }

export type SerializedTransaction = ReturnType<typeof serializeTransaction>

export type TransactionWithRelations = Transaction & {
  wallet?:        WalletWithRelations | null
  toWallet?:      WalletWithRelations | null
  category?:      CategoryWithParent | null
  recurring?:     RecurringTransaction | null
  originalAmount?: number | null
  finalAmount?:    number | null
}

// Summary / chart types ─────────────────────────────────────────────────────
export type TransactionSummary = {
  totalIncome:   number
  totalExpenses: number
  net:           number
}

export type MoneyFlowPoint = {
  month:    string
  income:   number
  expenses: number
}

// Form types ────────────────────────────────────────────────────────────────
export type TransactionFormData = {
  type:           TransactionType | ""
  name:           string
  amount:         string
  walletId:       string
  categoryId:     string
  date:           string
  note:           string
  // Transfer only
  toWalletId:     string
  transferFee:    string
  amountReceived: string
}

export type TransactionFilters = {
  type?:       TransactionType
  walletId?:   string
  categoryId?: string
  dateFrom?:   string
  dateTo?:     string
  search?:     string
}

// Dialog prop types ─────────────────────────────────────────────────────────
export interface AddTransactionDialogProps {
  open:         boolean
  onOpenChange: (open: boolean) => void
  onAdd?:       (transaction: SerializedTransaction) => void
}