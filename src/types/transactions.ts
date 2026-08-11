// src/types/transactions.ts
import type { AccountWithRelations } from "./accounts"
import type {
  Transaction,
  TransactionType,
  TransactionStatus,
  RecurringTransaction,
  Tag,
  TransactionSplit,
} from "../../generated/prisma/client"
import type { CategoryWithParent } from "./categories"
import type { serializeTransaction } from "@/src/lib/serializers"

export type { Transaction, TransactionType, TransactionStatus }

export type SerializedTransaction = ReturnType<typeof serializeTransaction>

export type TransactionWithRelations = Transaction & {
  account?:        AccountWithRelations | null
  toAccount?:      AccountWithRelations | null
  category?:       CategoryWithParent | null
  recurring?:      RecurringTransaction | null
  tags?:           Tag[]
  splits?:         TransactionSplit[]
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
  type:        TransactionType | ""
  name:        string
  amount:      string
  accountId:   string
  categoryId:  string
  date:        string
  note:        string
  status:      TransactionStatus
  // Transfer only
  toAccountId: string
  transferFee: string
  // Tags & splits
  tagIds?:     string[]
  splits?:     { categoryId?: string; amount: string; note?: string }[]
}

export type TransactionFilters = {
  type?:       TransactionType
  status?:     TransactionStatus
  accountId?:  string
  categoryId?: string
  tagId?:      string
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