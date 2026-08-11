// src/constants/transactions.ts
import type { TransactionType, TransactionStatus } from "@/src/types/transactions"

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  EXPENSE:  "Money Out",
  INCOME:   "Money In",
  TRANSFER: "Transfer",
}

export const TRANSACTION_TYPE_COLORS: Record<TransactionType, string> = {
  INCOME:   "text-green-400",
  EXPENSE:  "text-red-400",
  TRANSFER: "text-indigo-400",
}

export const TRANSACTION_TYPE_BG: Record<TransactionType, string> = {
  INCOME:   "bg-green-500/10 text-green-400 border-green-500/20",
  EXPENSE:  "bg-red-500/10 text-red-400 border-red-500/20",
  TRANSFER: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
}

export const TRANSACTION_STATUS_LABELS: Record<TransactionStatus, string> = {
  PENDING:  "Pending",
  REVIEWED: "Reviewed",
  FLAGGED:  "Flagged",
  HIDDEN:   "Hidden",
}

export const TRANSACTION_STATUS_BG: Record<TransactionStatus, string> = {
  PENDING:  "bg-yellow-500/10 text-yellow-500 border-yellow-500/40 dark:bg-yellow-500/10 dark:text-yellow-400 dark:border-yellow-500/20",
  REVIEWED: "bg-green-500/10 text-green-500 border-green-500/40 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20",
  FLAGGED:  "bg-red-500/10 text-red-500 border-red-500/40 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20",
  HIDDEN:   "bg-muted text-muted-foreground border-border",
}