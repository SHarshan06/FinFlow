// src/lib/serializers.ts
import type {
  Account,
  Transaction as PrismaTransaction,
  Category,
  RecurringTransaction,
  Goal,
  Tag,
  TransactionTag,
  TransactionSplit,
} from "../../generated/prisma/client"
import type { CategoryWithParent } from "@/src/types/categories"

export type { CategoryWithParent }

// ─────────────────────────────────────────────
// ACCOUNT
// ─────────────────────────────────────────────

export function serializeAccount(account: Account) {
  return {
    ...account,
    balance:     account.balance.toNumber(),
    creditLimit: account.creditLimit?.toNumber() ?? null,
  }
}

// ─────────────────────────────────────────────
// TRANSACTION
// ─────────────────────────────────────────────

type TransactionWithRelations = PrismaTransaction & {
  category?:    CategoryWithParent | null
  account?:     Account | null
  toAccount?:   Account | null
  fromAccount?: Account | null
  recurring?:   RecurringTransaction | null
  tags?:        (TransactionTag & { tag: Tag })[]
  splits?:      (TransactionSplit & { category?: Category | null })[]
  originalAmount?: number
  finalAmount?:    number
}

function serializeRecurringBare(r: RecurringTransaction) {
  return {
    ...r,
    amount: r.amount.toNumber(),
  }
}

function serializeSplit(split: TransactionSplit & { category?: Category | null }) {
  return {
    ...split,
    amount:   split.amount.toNumber(),
    category: split.category ?? null,
  }
}

export function serializeTransaction(tx: TransactionWithRelations) {
  return {
    ...tx,
    amount:         tx.amount.toNumber(),
    transferFee:    tx.transferFee?.toNumber()    ?? null,
    account:        tx.account     ? serializeAccount(tx.account)     : null,
    toAccount:      tx.toAccount   ? serializeAccount(tx.toAccount)   : null,
    fromAccount:    tx.fromAccount ? serializeAccount(tx.fromAccount) : null,
    category:       tx.category  ?? null,
    recurring:      tx.recurring ? serializeRecurringBare(tx.recurring) : null,
    tags:           tx.tags?.map(t => t.tag) ?? [],
    splits:         tx.splits?.map(serializeSplit) ?? [],
    originalAmount: tx.originalAmount ?? null,
    finalAmount:    tx.finalAmount    ?? null,
  }
}

// ─────────────────────────────────────────────
// RECURRING TRANSACTION
// ─────────────────────────────────────────────

type RecurringWithRelations = RecurringTransaction & {
  account?:  Account | null
  category?: CategoryWithParent | null
  goal?:     Goal | null
  transactions?: Array<{ id: string; date: Date; name: string | null; amount: any }>
}

export function serializeRecurring(r: RecurringWithRelations) {
  return {
    ...r,
    amount:   r.amount.toNumber(),
    account:  r.account  ? serializeAccount(r.account) : null,
    category: r.category ?? null,
    goal:     r.goal     ?? null,
    lastRunAt:    r.lastRunAt ? r.lastRunAt.toISOString() : null,
    transactions: (r.transactions ?? []).map(tx => ({
      id:     tx.id,
      date:   tx.date.toISOString(),
      name:   tx.name,
      amount: Number(tx.amount),
    })),
  }
}