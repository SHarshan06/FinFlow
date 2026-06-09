// transactions.ts
"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { serializeTransaction } from "@/src/lib/serializers"
import type {
  MoneyFlowPoint,
  TransactionFilters,
  TransactionFormData,
} from "@/src/types/transactions"

// ─────────────────────────────────────────────
// AUTH HELPER
// ─────────────────────────────────────────────
async function getDbUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) throw new Error("Unauthorized")
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("User not found")
  return user
}

// ─────────────────────────────────────────────
// SHARED INCLUDE
// ─────────────────────────────────────────────
const TX_INCLUDE = {
  category:  { include: { parent: true } },
  wallet:    true,
  toWallet:  true,
  recurring: true,
} as const

// ─────────────────────────────────────────────
// INTERNAL VALIDATION HELPERS
// ─────────────────────────────────────────────

function parseAmount(raw: string | undefined | null, label = "Amount"): number {
  if (!raw || raw.trim() === "") throw new Error(`${label} is required`)
  const n = parseFloat(raw)
  if (isNaN(n))     throw new Error(`${label} must be a number`)
  if (n <= 0)       throw new Error(`${label} must be greater than zero`)
  if (!isFinite(n)) throw new Error(`${label} is invalid`)
  if (n > 999_999_999_999) throw new Error(`${label} exceeds maximum allowed value`)
  return n
}

function parseFee(raw: string | undefined | null): number {
  if (!raw || raw.trim() === "") return 0
  const n = parseFloat(raw)
  if (isNaN(n) || !isFinite(n)) throw new Error("Transfer fee must be a number")
  if (n < 0)               throw new Error("Transfer fee cannot be negative")
  if (n > 999_999_999_999) throw new Error("Transfer fee exceeds maximum allowed value")
  return n
}

async function requireWallet(walletId: string, userId: string, label = "Wallet") {
  const wallet = await prisma.wallet.findFirst({
    where: { id: walletId, userId, deletedAt: null },
  })
  if (!wallet) throw new Error(`${label} not found or access denied`)
  return wallet
}

async function requireCategory(
  categoryId: string | null | undefined,
  type: "INCOME" | "EXPENSE",
  userId: string,
) {
  if (!categoryId) return
  const cat = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  })
  if (!cat) throw new Error("Category not found or access denied")
  if (cat.type && cat.type !== "BOTH" && cat.type !== type) {
    throw new Error(
      `This category belongs to ${cat.type.toLowerCase()} transactions and cannot be used for ${type.toLowerCase()} transactions`
    )
  }
}

// ─────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────
export async function getTransactions(filters?: TransactionFilters) {
  const user = await getDbUser()

  if (filters?.walletId) {
    await requireWallet(filters.walletId, user.id)
  }

  // Pass 1: lightweight fetch for running-balance walk
  const allTransactions = await prisma.transaction.findMany({
    where:   { userId: user.id, deletedAt: null },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: {
      id:             true,
      walletId:       true,
      type:           true,
      amount:         true,
      transferFee:    true,
      transferToId:   true,   // ← was toWalletId
      transferFromId: true,   // ← was fromWalletId
      transferPairId: true,
    },
  })

  const wallets = await prisma.wallet.findMany({
    where:  { userId: user.id, deletedAt: null },
    select: { id: true, balance: true },
  })

  const runningBalance = new Map<string, number>(
    wallets.map(w => [w.id, w.balance.toNumber()])
  )
  const balanceBefore = new Map<string, number>()
  const balanceAfter  = new Map<string, number>()

  for (const tx of [...allTransactions].reverse()) {
    const amount = tx.amount.toNumber()
    const fee    = tx.transferFee?.toNumber() ?? 0
    const after  = runningBalance.get(tx.walletId) ?? 0

    balanceAfter.set(tx.id, after)

    let before = after
    if (tx.type === "INCOME")  before = after - amount
    if (tx.type === "EXPENSE") before = after + amount
    if (tx.type === "TRANSFER") {
      // Outgoing leg: has BOTH transferFromId and transferToId
      const isOutgoing = !!tx.transferFromId && !!tx.transferToId
      before = isOutgoing ? after + amount + fee : after - amount
    }

    balanceBefore.set(tx.id, before)
    runningBalance.set(tx.walletId, before)
  }

  // Pass 2: filtered fetch with full relations
  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      deletedAt: null,
      ...(filters?.type       && { type: filters.type }),
      ...(filters?.walletId   && { walletId: filters.walletId }),
      ...(filters?.categoryId && { categoryId: filters.categoryId }),
      ...(filters?.search     && {
        name: { contains: filters.search, mode: "insensitive" },
      }),
      ...((filters?.dateFrom || filters?.dateTo) && {
        date: {
          ...(filters.dateFrom && { gte: new Date(filters.dateFrom) }),
          ...(filters.dateTo   && { lte: new Date(filters.dateTo) }),
        },
      }),
    },
    include: TX_INCLUDE,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  })

  return transactions.map(tx =>
    serializeTransaction({
      ...tx,
      originalAmount: balanceBefore.get(tx.id) ?? undefined,
      finalAmount:    balanceAfter.get(tx.id)  ?? undefined,
    })
  )
}

export async function getTransactionSummary(
  filters?: Pick<TransactionFilters, "walletId" | "dateFrom" | "dateTo">
) {
  const user = await getDbUser()

  if (filters?.walletId) {
    await requireWallet(filters.walletId, user.id)
  }

  const dateFilter =
    filters?.dateFrom || filters?.dateTo
      ? {
          date: {
            ...(filters.dateFrom && { gte: new Date(filters.dateFrom) }),
            ...(filters.dateTo   && { lte: new Date(filters.dateTo) }),
          },
        }
      : {}

  const [income, expenses] = await Promise.all([
    prisma.transaction.aggregate({
      where: {
        userId:    user.id,
        deletedAt: null,
        type:      "INCOME",
        ...(filters?.walletId && { walletId: filters.walletId }),
        ...dateFilter,
      },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: {
        userId:    user.id,
        deletedAt: null,
        type:      "EXPENSE",
        ...(filters?.walletId && { walletId: filters.walletId }),
        ...dateFilter,
      },
      _sum: { amount: true },
    }),
  ])

  const totalIncome   = income._sum.amount?.toNumber()   ?? 0
  const totalExpenses = expenses._sum.amount?.toNumber() ?? 0

  return { totalIncome, totalExpenses, net: totalIncome - totalExpenses }
}

export async function getMoneyFlow(): Promise<MoneyFlowPoint[]> {
  const user = await getDbUser()

  const sixMonthsAgo = new Date()
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
  sixMonthsAgo.setDate(1)

  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      deletedAt: null,
      type:      { in: ["INCOME", "EXPENSE"] },
      date:      { gte: sixMonthsAgo },
    },
    select: { type: true, amount: true, date: true },
  })

  const map = new Map<string, { income: number; expenses: number }>()

  for (const tx of transactions) {
    const key   = new Date(tx.date).toLocaleString("default", { month: "short" })
    const entry = map.get(key) ?? { income: 0, expenses: 0 }
    const amt   = tx.amount.toNumber()
    if (tx.type === "INCOME") entry.income   += amt
    else                      entry.expenses += amt
    map.set(key, entry)
  }

  const months: MoneyFlowPoint[] = []
  for (let i = 5; i >= 0; i--) {
    const d     = new Date()
    d.setMonth(d.getMonth() - i)
    const label = d.toLocaleString("default", { month: "short" })
    const entry = map.get(label) ?? { income: 0, expenses: 0 }
    months.push({ month: label, income: entry.income, expenses: entry.expenses })
  }

  return months
}

// ─────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────
export async function createTransaction(data: TransactionFormData) {
  if (!data.type)     throw new Error("Transaction type is required")
  if (!data.walletId) throw new Error("Wallet is required")
  if (!data.date)     throw new Error("Date is required")

  const user   = await getDbUser()
  const amount = parseAmount(data.amount)

  const wallet = await requireWallet(data.walletId, user.id)

  if (data.type === "TRANSFER") return createTransfer(user.id, data, amount)

  const type = data.type as "INCOME" | "EXPENSE"

  if (!data.categoryId) throw new Error("Category is required")
  await requireCategory(data.categoryId, type, user.id)

  const tx = await prisma.$transaction(async (db) => {
    const transaction = await db.transaction.create({
      data: {
        userId:     user.id,
        walletId:   data.walletId,
        categoryId: data.categoryId,
        type,
        name:       data.name     || null,
        amount,
        note:       data.note     || null,
        date:       new Date(data.date),
        currency:   wallet.currency,  // ← required field
      },
      include: TX_INCLUDE,
    })

    await db.wallet.update({
      where: { id: data.walletId },
      data:  { balance: { [type === "INCOME" ? "increment" : "decrement"]: amount } },
    })

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Transaction",
        entityId: transaction.id,
        action:   "CREATE",
        diff:     { after: { ...transaction, amount } },
      },
    })

    return transaction
  })

  return serializeTransaction(tx)
}

async function createTransfer(
  userId: string,
  data: TransactionFormData,
  amount: number,
) {
  if (!data.toWalletId) throw new Error("Destination wallet is required")
  if (data.walletId === data.toWalletId)
    throw new Error("Source and destination wallets must be different")

  const [fromWallet, toWallet] = await Promise.all([
    requireWallet(data.walletId,   userId, "Source wallet"),
    requireWallet(data.toWalletId, userId, "Destination wallet"),
  ])

  const fee            = parseFee(data.transferFee)
  const amountReceived = data.amountReceived
    ? parseAmount(data.amountReceived, "Amount received")
    : amount

  const [outTx] = await prisma.$transaction(async (db) => {
    const outgoing = await db.transaction.create({
      data: {
        userId,
        walletId:       data.walletId,
        type:           "TRANSFER",
        name:           data.name || "Transfer",
        amount,
        amountReceived,
        transferFee:    fee || null,
        note:           data.note || null,
        date:           new Date(data.date),
        currency:       fromWallet.currency,  // ← required field
        transferFromId: data.walletId,        // ← was fromWalletId
        transferToId:   data.toWalletId,      // ← was toWalletId
      },
      include: TX_INCLUDE,
    })

    const incoming = await db.transaction.create({
      data: {
        userId,
        walletId:       data.toWalletId,
        type:           "TRANSFER",
        name:           data.name || "Transfer",
        amount:         amountReceived,
        note:           data.note || null,
        date:           new Date(data.date),
        currency:       toWallet.currency,    // ← required field
        transferFromId: data.walletId,        // ← was fromWalletId
        transferToId:   data.toWalletId,      // ← was toWalletId
        transferPairId: outgoing.id,
      },
      include: TX_INCLUDE,
    })

    await db.transaction.update({
      where: { id: outgoing.id },
      data:  { transferPairId: incoming.id },
    })

    await db.wallet.update({
      where: { id: data.walletId },
      data:  { balance: { decrement: amount + fee } },
    })
    await db.wallet.update({
      where: { id: data.toWalletId },
      data:  { balance: { increment: amountReceived } },
    })

    await db.auditLog.create({
      data: {
        userId,
        entity:   "Transaction",
        entityId: outgoing.id,
        action:   "CREATE",
        diff:     { after: { ...outgoing, amount, pairedId: incoming.id } },
      },
    })

    return [outgoing, incoming]
  })

  return serializeTransaction(outTx)
}

// ─────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────
export async function updateTransaction(
  id: string,
  data: Partial<TransactionFormData>,
) {
  const user = await getDbUser()

  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  })
  if (!existing) throw new Error("Transaction not found")

  if (existing.type === "TRANSFER") {
    return updateTransfer(id, existing, data, user.id)
  }

  const newType: "INCOME" | "EXPENSE" =
    data.type === "INCOME" || data.type === "EXPENSE"
      ? data.type
      : (existing.type as "INCOME" | "EXPENSE")

  const newAmount = data.amount ? parseAmount(data.amount) : null

  const incomingCategoryId =
    data.categoryId !== undefined ? data.categoryId : existing.categoryId
  if (!incomingCategoryId) throw new Error("Category is required")
  await requireCategory(incomingCategoryId, newType, user.id)

  const tx = await prisma.$transaction(async (db) => {
    await db.wallet.update({
      where: { id: existing.walletId },
      data: {
        balance: {
          [existing.type === "INCOME" ? "decrement" : "increment"]: existing.amount,
        },
      },
    })

    const updated = await db.transaction.update({
      where: { id },
      data: {
        type: newType,
        ...(data.name !== undefined          && { name:       data.name || null }),
        ...(incomingCategoryId !== undefined  && { categoryId: incomingCategoryId || null }),
        ...(data.note !== undefined           && { note:       data.note || null }),
        ...(data.date                         && { date:       new Date(data.date) }),
        ...(newAmount !== null                && { amount:     newAmount }),
        ...((data.type || data.categoryId !== undefined) && {
          isCategoryConfirmed: false,
        }),
      },
      include: TX_INCLUDE,
    })

    const appliedAmount = newAmount ?? existing.amount.toNumber()
    await db.wallet.update({
      where: { id: existing.walletId },
      data: {
        balance: {
          [newType === "INCOME" ? "increment" : "decrement"]: appliedAmount,
        },
      },
    })

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Transaction",
        entityId: id,
        action:   "UPDATE",
        diff: {
          before: { ...existing, amount: existing.amount.toNumber() },
          after:  { ...updated,  amount: appliedAmount },
        },
      },
    })

    return updated
  })

  return serializeTransaction(tx)
}

async function updateTransfer(
  id: string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  existing: any,
  data: Partial<TransactionFormData>,
  userId: string,
) {
  if (!existing.transferPairId) throw new Error("Transfer is missing its paired leg")

  const paired = await prisma.transaction.findFirst({
    where: { id: existing.transferPairId, deletedAt: null },
  })
  if (!paired) throw new Error("Paired transfer leg not found or already deleted")

  // Outgoing leg has BOTH transferFromId and transferToId
  const isExistingOutgoing = !!existing.transferToId && !!existing.transferFromId
  const outgoing = isExistingOutgoing ? existing : paired
  const incoming = isExistingOutgoing ? paired   : existing

  const oldAmount         = outgoing.amount.toNumber()                      as number
  const oldFee            = outgoing.transferFee?.toNumber()      ?? 0      as number
  const oldAmountReceived = outgoing.amountReceived?.toNumber()   ?? oldAmount as number

  const newAmount         = data.amount
    ? parseAmount(data.amount)
    : oldAmount
  const newFee            = data.transferFee !== undefined
    ? parseFee(data.transferFee)
    : oldFee
  const newAmountReceived = data.amountReceived
    ? parseAmount(data.amountReceived, "Amount received")
    : (data.amount ? newAmount : oldAmountReceived)

  const tx = await prisma.$transaction(async (db) => {
    await db.wallet.update({
      where: { id: outgoing.walletId },
      data:  { balance: { increment: oldAmount + oldFee } },
    })
    await db.wallet.update({
      where: { id: incoming.walletId },
      data:  { balance: { decrement: oldAmountReceived } },
    })

    await db.wallet.update({
      where: { id: outgoing.walletId },
      data:  { balance: { decrement: newAmount + newFee } },
    })
    await db.wallet.update({
      where: { id: incoming.walletId },
      data:  { balance: { increment: newAmountReceived } },
    })

    const updatedOutgoing = await db.transaction.update({
      where: { id: outgoing.id },
      data: {
        ...(data.name !== undefined && { name: data.name || outgoing.name }),
        ...(data.note !== undefined && { note: data.note || null }),
        ...(data.date              && { date: new Date(data.date) }),
        amount:         newAmount,
        transferFee:    newFee || null,
        amountReceived: newAmountReceived,
      },
      include: TX_INCLUDE,
    })

    await db.transaction.update({
      where: { id: incoming.id },
      data: {
        ...(data.name !== undefined && { name: data.name || incoming.name }),
        ...(data.note !== undefined && { note: data.note || null }),
        ...(data.date              && { date: new Date(data.date) }),
        amount: newAmountReceived,
      },
    })

    await db.auditLog.create({
      data: {
        userId,
        entity:   "Transaction",
        entityId: outgoing.id,
        action:   "UPDATE",
        diff: {
          before: { amount: oldAmount, fee: oldFee, amountReceived: oldAmountReceived },
          after:  { amount: newAmount, fee: newFee, amountReceived: newAmountReceived },
        },
      },
    })

    return updatedOutgoing
  })

  return serializeTransaction(tx)
}

// ─────────────────────────────────────────────
// DELETE (soft delete)
// ─────────────────────────────────────────────
export async function deleteTransaction(id: string) {
  const user = await getDbUser()

  const existing = await prisma.transaction.findFirst({
    where: { id, userId: user.id, deletedAt: null },
  })
  if (!existing) throw new Error("Transaction not found")

  await prisma.$transaction(async (db) => {
    if (existing.type === "TRANSFER" && existing.transferPairId) {
      const pairedId = existing.transferPairId
      const paired   = await db.transaction.findFirst({
        where: { id: pairedId, deletedAt: null },
      })

      // Outgoing leg has BOTH transferFromId and transferToId
      const isExistingOutgoing = !!existing.transferToId && !!existing.transferFromId
      const outgoing = isExistingOutgoing ? existing : paired
      const incoming = isExistingOutgoing ? paired   : existing

      if (outgoing && incoming) {
        const sentAmount     = outgoing.amount.toNumber()
        const receivedAmount = outgoing.amountReceived?.toNumber() ?? sentAmount
        const fee            = outgoing.transferFee?.toNumber()    ?? 0

        await db.wallet.update({
          where: { id: outgoing.walletId },
          data:  { balance: { increment: sentAmount + fee } },
        })
        await db.wallet.update({
          where: { id: incoming.walletId },
          data:  { balance: { decrement: receivedAmount } },
        })
      }

      await db.transaction.updateMany({
        where: {
          id:        { in: [id, pairedId] },
          deletedAt: null,
        },
        data: { deletedAt: new Date() },
      })
    } else {
      await db.wallet.update({
        where: { id: existing.walletId },
        data: {
          balance: {
            [existing.type === "INCOME" ? "decrement" : "increment"]: existing.amount,
          },
        },
      })
      await db.transaction.update({
        where: { id },
        data:  { deletedAt: new Date() },
      })
    }

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Transaction",
        entityId: id,
        action:   "DELETE",
        diff:     { before: { ...existing, amount: existing.amount.toNumber() } },
      },
    })
  })
}