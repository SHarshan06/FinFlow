"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { serializeTransaction } from "@/src/lib/serializers"
import { recordNetWorthSnapshot, backfillNetWorthSnapshots } from "@/src/actions/analytics"
import type { TransactionFilters, TransactionFormData } from "@/src/types/transactions"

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
// NET WORTH SYNC HELPER
// ─────────────────────────────────────────────
async function syncNetWorth(date: Date) {
  const now   = new Date()
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const txDay = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())

  if (txDay === today) {
    await recordNetWorthSnapshot()
  } else {
    await backfillNetWorthSnapshots(new Date(txDay))
  }
}

// ─────────────────────────────────────────────
// SHARED INCLUDE
// ─────────────────────────────────────────────
const TX_INCLUDE = {
  category:    { include: { parent: true } },
  account:     true,
  toAccount:   true,
  fromAccount: true,
  recurring:   true,
  tags:        { include: { tag: true } },
  splits:      { include: { category: true } },
} as const

// ─────────────────────────────────────────────
// VALIDATION HELPERS
// ─────────────────────────────────────────────
function parseAmount(raw: string | undefined | null, label = "Amount"): number {
  if (!raw || raw.trim() === "") throw new Error(`${label} is required`)
  const n = parseFloat(raw)
  if (isNaN(n))            throw new Error(`${label} must be a number`)
  if (n <= 0)              throw new Error(`${label} must be greater than zero`)
  if (!isFinite(n))        throw new Error(`${label} is invalid`)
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

async function requireAccount(accountId: string, userId: string, label = "Account") {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  })
  if (!account) throw new Error(`${label} not found or access denied`)
  return account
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

  if (filters?.accountId) {
    await requireAccount(filters.accountId, user.id)
  }

  const allTransactions = await prisma.transaction.findMany({
    where:   { userId: user.id, deletedAt: null },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    select: {
      id:             true,
      accountId:      true,
      type:           true,
      amount:         true,
      transferFee:    true,
      transferToId:   true,
      transferFromId: true,
      transferPairId: true,
    },
  })

  const accounts = await prisma.account.findMany({
    where:  { userId: user.id, deletedAt: null },
    select: { id: true, balance: true },
  })

  const runningBalance = new Map<string, number>(
    accounts.map(a => [a.id, a.balance.toNumber()])
  )
  const balanceBefore = new Map<string, number>()
  const balanceAfter  = new Map<string, number>()

  for (const tx of [...allTransactions].reverse()) {
    const amount = tx.amount.toNumber()
    const fee    = tx.transferFee?.toNumber() ?? 0
    const after  = runningBalance.get(tx.accountId) ?? 0

    balanceAfter.set(tx.id, after)

    let before = after
    if (tx.type === "INCOME")  before = after - amount
    if (tx.type === "EXPENSE") before = after + amount
    if (tx.type === "TRANSFER") {
      const isOutgoing = tx.accountId === tx.transferFromId
      before = isOutgoing ? after + amount + fee : after - amount
    }

    balanceBefore.set(tx.id, before)
    runningBalance.set(tx.accountId, before)
  }

  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      deletedAt: null,
      ...(filters?.type       && { type: filters.type }),
      ...(filters?.status     && { status: filters.status }),
      ...(filters?.accountId  && { accountId: filters.accountId }),
      ...(filters?.categoryId && { categoryId: filters.categoryId }),
      ...(filters?.tagId      && { tags: { some: { tagId: filters.tagId } } }),
      ...(filters?.search     && { name: { contains: filters.search, mode: "insensitive" } }),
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

// ─────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────
export async function createTransaction(data: TransactionFormData) {
  if (!data.type)      throw new Error("Transaction type is required")
  if (!data.accountId) throw new Error("Account is required")
  if (!data.date)      throw new Error("Date is required")

  const user   = await getDbUser()
  const amount = parseAmount(data.amount)
  await requireAccount(data.accountId, user.id)

  if (data.type === "TRANSFER") {
    const result = await createTransfer(user.id, data, amount)
    await syncNetWorth(new Date(data.date))
    return result
  }

  const type = data.type as "INCOME" | "EXPENSE"

  if (!data.categoryId && (!data.splits || data.splits.length === 0))
    throw new Error("Category is required")
  if (data.categoryId) await requireCategory(data.categoryId, type, user.id)

  if (data.splits?.length) {
    const splitsTotal = data.splits.reduce((s, sp) => s + parseFloat(sp.amount || "0"), 0)
    if (Math.abs(splitsTotal - amount) > 0.01)
      throw new Error("Split amounts must add up to the transaction amount")
  }

  const tx = await prisma.$transaction(async (db) => {
    const transaction = await db.transaction.create({
      data: {
        userId:     user.id,
        accountId:  data.accountId,
        categoryId: data.categoryId || null,
        type,
        name:       data.name || null,
        amount,
        note:       data.note || null,
        date:       new Date(data.date),
        status:     data.status ?? "PENDING",
        ...(data.tagIds?.length && {
          tags: { create: data.tagIds.map(tagId => ({ tagId })) },
        }),
        ...(data.splits?.length && {
          splits: {
            create: data.splits.map(sp => ({
              categoryId: sp.categoryId || null,
              amount:     parseFloat(sp.amount),
              note:       sp.note || null,
            })),
          },
        }),
      },
      include: TX_INCLUDE,
    })

    await db.account.update({
      where: { id: data.accountId },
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

  await syncNetWorth(new Date(data.date))

  return serializeTransaction(tx)
}

async function createTransfer(userId: string, data: TransactionFormData, amount: number) {
  if (!data.toAccountId) throw new Error("Destination account is required")
  if (data.accountId === data.toAccountId)
    throw new Error("Source and destination accounts must be different")

  await Promise.all([
    requireAccount(data.accountId,   userId, "Source account"),
    requireAccount(data.toAccountId, userId, "Destination account"),
  ])

  const fee = parseFee(data.transferFee)

  const [outTx] = await prisma.$transaction(async (db) => {
    const outgoing = await db.transaction.create({
      data: {
        userId,
        accountId:      data.accountId,
        type:           "TRANSFER",
        name:           data.name || "Transfer",
        amount,
        transferFee:    fee || null,
        note:           data.note || null,
        date:           new Date(data.date),
        transferFromId: data.accountId,
        transferToId:   data.toAccountId,
        status:         "PENDING",
      },
      include: TX_INCLUDE,
    })

    const incoming = await db.transaction.create({
      data: {
        userId,
        accountId:      data.toAccountId,
        type:           "TRANSFER",
        name:           data.name || "Transfer",
        amount,
        note:           data.note || null,
        date:           new Date(data.date),
        transferFromId: data.accountId,
        transferToId:   data.toAccountId,
        transferPairId: outgoing.id,
        status:         "PENDING",
      },
      include: TX_INCLUDE,
    })

    await db.transaction.update({
      where: { id: outgoing.id },
      data:  { transferPairId: incoming.id },
    })

    await db.account.update({
      where: { id: data.accountId },
      data:  { balance: { decrement: amount + fee } },
    })
    await db.account.update({
      where: { id: data.toAccountId },
      data:  { balance: { increment: amount } },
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
export async function updateTransaction(id: string, data: Partial<TransactionFormData>) {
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
  if (!incomingCategoryId && (!data.splits || data.splits.length === 0))
    throw new Error("Category is required")
  if (incomingCategoryId) await requireCategory(incomingCategoryId, newType, user.id)

  if (data.splits?.length) {
    const appliedAmount = newAmount ?? existing.amount.toNumber()
    const splitsTotal = data.splits.reduce((s, sp) => s + parseFloat(sp.amount || "0"), 0)
    if (Math.abs(splitsTotal - appliedAmount) > 0.01)
      throw new Error("Split amounts must add up to the transaction amount")
  }

  const tx = await prisma.$transaction(async (db) => {
    await db.account.update({
      where: { id: existing.accountId },
      data:  { balance: { [existing.type === "INCOME" ? "decrement" : "increment"]: existing.amount } },
    })

    if (data.tagIds !== undefined) {
      await db.transactionTag.deleteMany({ where: { transactionId: id } })
    }
    if (data.splits !== undefined) {
      await db.transactionSplit.deleteMany({ where: { transactionId: id } })
    }

    const updated = await db.transaction.update({
      where: { id },
      data: {
        type: newType,
        ...(data.name !== undefined           && { name:       data.name || null }),
        ...(incomingCategoryId !== undefined   && { categoryId: incomingCategoryId || null }),
        ...(data.note !== undefined            && { note:       data.note || null }),
        ...(data.date                          && { date:       new Date(data.date) }),
        ...(newAmount !== null                 && { amount:     newAmount }),
        ...(data.status                        && { status:     data.status }),
        ...((data.type || data.categoryId !== undefined) && { isCategoryConfirmed: false }),
        ...(data.tagIds?.length && {
          tags: { create: data.tagIds.map(tagId => ({ tagId })) },
        }),
        ...(data.splits?.length && {
          splits: {
            create: data.splits.map(sp => ({
              categoryId: sp.categoryId || null,
              amount:     parseFloat(sp.amount),
              note:       sp.note || null,
            })),
          },
        }),
      },
      include: TX_INCLUDE,
    })

    const appliedAmount = newAmount ?? existing.amount.toNumber()
    await db.account.update({
      where: { id: existing.accountId },
      data:  { balance: { [newType === "INCOME" ? "increment" : "decrement"]: appliedAmount } },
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

  // Use the earlier of old/new date so both ranges get corrected
  const earliestDate = new Date(Math.min(
    new Date(existing.date).getTime(),
    data.date ? new Date(data.date).getTime() : new Date(existing.date).getTime(),
  ))
  await syncNetWorth(earliestDate)

  return serializeTransaction(tx)
}

async function updateTransfer(
  id: string,
  existing: any,
  data: Partial<TransactionFormData>,
  userId: string,
) {
  if (!existing.transferPairId) throw new Error("Transfer is missing its paired leg")

  const paired = await prisma.transaction.findFirst({
    where: { id: existing.transferPairId, deletedAt: null },
  })
  if (!paired) throw new Error("Paired transfer leg not found or already deleted")

  const isExistingOutgoing = existing.accountId === existing.transferFromId
  const outgoing = isExistingOutgoing ? existing : paired
  const incoming = isExistingOutgoing ? paired   : existing

  const oldAmount = outgoing.amount.toNumber()
  const oldFee    = outgoing.transferFee?.toNumber() ?? 0
  const newAmount = data.amount      ? parseAmount(data.amount)      : oldAmount
  const newFee    = data.transferFee !== undefined ? parseFee(data.transferFee) : oldFee

  const tx = await prisma.$transaction(async (db) => {
    await db.account.update({ where: { id: outgoing.accountId }, data: { balance: { increment: oldAmount + oldFee } } })
    await db.account.update({ where: { id: incoming.accountId }, data: { balance: { decrement: oldAmount } } })
    await db.account.update({ where: { id: outgoing.accountId }, data: { balance: { decrement: newAmount + newFee } } })
    await db.account.update({ where: { id: incoming.accountId }, data: { balance: { increment: newAmount } } })

    const updatedOutgoing = await db.transaction.update({
      where: { id: outgoing.id },
      data: {
        ...(data.name !== undefined && { name: data.name || outgoing.name }),
        ...(data.note !== undefined && { note: data.note || null }),
        ...(data.date              && { date: new Date(data.date) }),
        amount:      newAmount,
        transferFee: newFee || null,
      },
      include: TX_INCLUDE,
    })

    await db.transaction.update({
      where: { id: incoming.id },
      data: {
        ...(data.name !== undefined && { name: data.name || incoming.name }),
        ...(data.note !== undefined && { note: data.note || null }),
        ...(data.date              && { date: new Date(data.date) }),
        amount: newAmount,
      },
    })

    await db.auditLog.create({
      data: {
        userId,
        entity:   "Transaction",
        entityId: outgoing.id,
        action:   "UPDATE",
        diff: {
          before: { amount: oldAmount, fee: oldFee },
          after:  { amount: newAmount, fee: newFee },
        },
      },
    })

    return updatedOutgoing
  })

  const earliestDate = new Date(Math.min(
    new Date(existing.date).getTime(),
    data.date ? new Date(data.date).getTime() : new Date(existing.date).getTime(),
  ))
  await syncNetWorth(earliestDate)

  return serializeTransaction(tx)
}

// ─────────────────────────────────────────────
// DELETE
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
      const paired   = await db.transaction.findFirst({ where: { id: pairedId, deletedAt: null } })

      const isExistingOutgoing = existing.accountId === existing.transferFromId
      const outgoing = isExistingOutgoing ? existing : paired
      const incoming = isExistingOutgoing ? paired   : existing

      if (outgoing && incoming) {
        const sentAmount = outgoing.amount.toNumber()
        const fee        = outgoing.transferFee?.toNumber() ?? 0
        await db.account.update({ where: { id: outgoing.accountId }, data: { balance: { increment: sentAmount + fee } } })
        await db.account.update({ where: { id: incoming.accountId }, data: { balance: { decrement: sentAmount } } })
      }

      await db.transaction.updateMany({
        where: { id: { in: [id, pairedId] }, deletedAt: null },
        data:  { deletedAt: new Date() },
      })
    } else {
      await db.account.update({
        where: { id: existing.accountId },
        data:  { balance: { [existing.type === "INCOME" ? "decrement" : "increment"]: existing.amount } },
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

  await syncNetWorth(new Date(existing.date))
}