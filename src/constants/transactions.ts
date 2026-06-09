import type { TransactionType } from "@/src/types/transactions"

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  INCOME:   "Money In",
  EXPENSE:  "Money Out",
  TRANSFER: "Transfer",
}

export const TRANSACTION_TYPE_COLORS: Record<TransactionType, string> = {
  INCOME:   "text-green-400",
  EXPENSE:  "text-red-400",
  TRANSFER: "text-indigo-400",
}

export const TRANSACTION_TYPE_BG: Record<TransactionType, string> = {
  INCOME: "bg-green-500/10 text-green-400 border-green-500/20",
  EXPENSE: "bg-red-500/10 text-red-400 border-red-500/20",
  TRANSFER: "bg-indigo-500/10 text-indigo-400 border-indigo-500/20",
}

export function formatTransactionAmount(amount: number, type: TransactionType) {
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Math.abs(amount))

  if (type === "INCOME")   return `+${formatted}`
  if (type === "EXPENSE")  return `-${formatted}`
  return formatted
}