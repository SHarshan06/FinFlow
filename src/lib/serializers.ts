// src/lib/serializers.ts
import type {
  Wallet,
  Transaction as PrismaTransaction,
  Category,
  RecurringTransaction,
  Goal,
} from "../../generated/prisma/client"
import type { CategoryWithParent } from "@/src/types/categories"

export type { CategoryWithParent }

// ─────────────────────────────────────────────
// WALLET
// ─────────────────────────────────────────────
export function serializeWallet(wallet: Wallet) {
  return {
    ...wallet,
    balance:     wallet.balance.toNumber(),
    creditLimit: wallet.creditLimit?.toNumber() ?? null,
  }
}

// ─────────────────────────────────────────────
// TRANSACTION
// ─────────────────────────────────────────────
type TransactionWithRelations = PrismaTransaction & {
  category?:  CategoryWithParent | null
  wallet?:    Wallet | null
  toWallet?:  Wallet | null
  recurring?: RecurringTransaction | null
  originalAmount?: number
  finalAmount?:    number
}

function serializeRecurringBare(r: RecurringTransaction) {
  return {
    ...r,
    amount: r.amount.toNumber(),
  }
}

export function serializeTransaction(tx: TransactionWithRelations) {
  return {
    ...tx,
    amount:         tx.amount.toNumber(),
    exchangeRate:   tx.exchangeRate.toNumber(),
    transferFee:    tx.transferFee?.toNumber()    ?? null,
    amountReceived: tx.amountReceived?.toNumber() ?? null,
    wallet:         tx.wallet    ? serializeWallet(tx.wallet)           : null,
    toWallet:       tx.toWallet  ? serializeWallet(tx.toWallet)         : null,
    category:       tx.category  ?? null,
    recurring:      tx.recurring ? serializeRecurringBare(tx.recurring) : null,
    originalAmount: tx.originalAmount ?? null,
    finalAmount:    tx.finalAmount    ?? null,
  }
}

// ─────────────────────────────────────────────
// RECURRING TRANSACTION
// ─────────────────────────────────────────────
type RecurringWithRelations = RecurringTransaction & {
  wallet?:   Wallet | null
  category?: CategoryWithParent | null
  goal?:     Goal | null
}

export function serializeRecurring(r: RecurringWithRelations) {
  return {
    ...r,
    amount:   r.amount.toNumber(),
    wallet:   r.wallet   ? serializeWallet(r.wallet) : null,
    category: r.category ?? null,
    goal:     r.goal     ?? null,
  }
}