// recurring.ts
"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { serializeRecurring } from "@/src/lib/serializers"
import type { RecurringFrequency } from "../../generated/prisma/client"

async function getDbUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) throw new Error("Unauthorized")
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("User not found")
  return user
}

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
function advanceDate(from: Date, frequency: RecurringFrequency, customDays?: number | null): Date {
  const next = new Date(from)
  switch (frequency) {
    case "DAILY":     next.setDate(next.getDate() + 1);         break
    case "WEEKLY":    next.setDate(next.getDate() + 7);         break
    case "BIWEEKLY":  next.setDate(next.getDate() + 14);        break
    case "MONTHLY":   next.setMonth(next.getMonth() + 1);       break
    case "QUARTERLY": next.setMonth(next.getMonth() + 3);       break
    case "YEARLY":    next.setFullYear(next.getFullYear() + 1); break
    case "CUSTOM":    next.setDate(next.getDate() + (customDays ?? 1)); break
  }
  return next
}

function isExpired(r: {
  endDate:         Date | null
  maxOccurrences:  number | null
  occurrenceCount: number
}): boolean {
  if (r.endDate       && new Date() > r.endDate)                    return true
  if (r.maxOccurrences && r.occurrenceCount >= r.maxOccurrences)    return true
  return false
}

async function requireWallet(walletId: string, userId: string, label = "Wallet") {
  const wallet = await prisma.wallet.findFirst({
    where: { id: walletId, userId, deletedAt: null },
  })
  if (!wallet) throw new Error(`${label} not found or access denied`)
  return wallet
}

const RECURRING_INCLUDE = {
  wallet:   true,
  category: { include: { parent: true } },
} as const

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────
export type RecurringFormData = {
  type:           "INCOME" | "EXPENSE" | ""
  name:           string
  amount:         string
  walletId:       string
  categoryId:     string
  frequency:      RecurringFrequency | ""
  customDays:     string
  startDate:      string
  endDate:        string
  maxOccurrences: string
  note:           string
}

// ─────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────
export async function getRecurringTransactions() {
  const user = await getDbUser()

  const rows = await prisma.recurringTransaction.findMany({
    where:   { userId: user.id },
    include: RECURRING_INCLUDE,
    orderBy: { createdAt: "desc" },
  })

  return rows.map(serializeRecurring)
}

// ─────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────
export async function createRecurringTransaction(data: RecurringFormData) {
  if (!data.type)      throw new Error("Type is required")
  if (!data.walletId)  throw new Error("Wallet is required")
  if (!data.frequency) throw new Error("Frequency is required")
  if (!data.name)      throw new Error("Name is required")

  const user   = await getDbUser()
  const amount = parseFloat(data.amount)
  if (isNaN(amount) || amount <= 0) throw new Error("Invalid amount")

  // Validate wallet ownership
  await requireWallet(data.walletId, user.id)

  const startDate = new Date(data.startDate)
  if (isNaN(startDate.getTime())) throw new Error("Invalid start date")

  const row = await prisma.$transaction(async (db) => {
    const created = await db.recurringTransaction.create({
      data: {
        userId:     user.id,
        walletId:   data.walletId,
        categoryId: data.categoryId || null,
        type:       data.type as "INCOME" | "EXPENSE",
        name:       data.name,
        amount,
        note:       data.note          || null,
        frequency:  data.frequency     as RecurringFrequency,
        customDays: data.customDays    ? parseInt(data.customDays)    : null,
        startDate,
        endDate:    data.endDate       ? new Date(data.endDate)       : null,
        nextDueAt:  startDate,
        maxOccurrences: data.maxOccurrences ? parseInt(data.maxOccurrences) : null,
      },
      include: RECURRING_INCLUDE,
    })

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "RecurringTransaction",
        entityId: created.id,
        action:   "CREATE",
        diff:     { after: { ...created, amount } },
      },
    })

    return created
  })

  return serializeRecurring(row)
}

// ─────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────
export async function updateRecurringTransaction(
  id: string,
  data: Partial<RecurringFormData & { isActive?: boolean }>
) {
  const user = await getDbUser()

  const existing = await prisma.recurringTransaction.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Recurring transaction not found")

  const row = await prisma.$transaction(async (db) => {
    const updated = await db.recurringTransaction.update({
      where: { id, userId: user.id },
      data: {
        ...(data.name !== undefined      && { name: data.name }),
        ...(data.note !== undefined      && { note: data.note || null }),
        ...(data.amount                  && { amount: parseFloat(data.amount) }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
        ...(data.frequency               && { frequency: data.frequency as RecurringFrequency }),
        ...(data.customDays !== undefined && {
          customDays: data.customDays ? parseInt(data.customDays) : null,
        }),
        ...(data.endDate !== undefined && {
          endDate: data.endDate ? new Date(data.endDate) : null,
        }),
        ...(data.maxOccurrences !== undefined && {
          maxOccurrences: data.maxOccurrences ? parseInt(data.maxOccurrences) : null,
        }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
      include: RECURRING_INCLUDE,
    })

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "RecurringTransaction",
        entityId: id,
        action:   "UPDATE",
        diff: {
          before: { ...existing, amount: existing.amount.toNumber() },
          after:  { ...updated,  amount: updated.amount.toNumber() },
        },
      },
    })

    return updated
  })

  return serializeRecurring(row)
}

// ─────────────────────────────────────────────
// PAUSE / RESUME
// ─────────────────────────────────────────────
export async function pauseRecurringTransaction(id: string) {
  const user = await getDbUser()
  const row = await prisma.recurringTransaction.update({
    where:   { id, userId: user.id },
    data:    { isActive: false },
    include: RECURRING_INCLUDE,
  })
  return serializeRecurring(row)
}

export async function resumeRecurringTransaction(id: string) {
  const user = await getDbUser()
  const row = await prisma.recurringTransaction.update({
    where:   { id, userId: user.id },
    data:    { isActive: true },
    include: RECURRING_INCLUDE,
  })
  return serializeRecurring(row)
}

// ─────────────────────────────────────────────
// DELETE
// ─────────────────────────────────────────────
export async function deleteRecurringTransaction(id: string) {
  const user = await getDbUser()

  const existing = await prisma.recurringTransaction.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Recurring transaction not found")

  await prisma.$transaction(async (db) => {
    await db.recurringTransaction.delete({
      where: { id, userId: user.id },
    })

    await db.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "RecurringTransaction",
        entityId: id,
        action:   "DELETE",
        diff:     { before: { ...existing, amount: existing.amount.toNumber() } },
      },
    })
  })
}

// ─────────────────────────────────────────────
// PROCESS (called by cron job)
// ─────────────────────────────────────────────
export async function processRecurringTransactions() {
  const due = await prisma.recurringTransaction.findMany({
    where: {
      isActive:  true,
      nextDueAt: { lte: new Date() },
    },
    include: { wallet: true },
  })

  const results = await Promise.allSettled(
    due.map(async (r) => {
      if (r.type !== "INCOME" && r.type !== "EXPENSE") {
        console.warn(
          `[processRecurring] Skipping recurring ${r.id} — unsupported type "${r.type}". ` +
          `Only INCOME and EXPENSE are supported.`
        )
        return
      }

      if (isExpired(r)) {
        await prisma.recurringTransaction.update({
          where: { id: r.id },
          data:  { isActive: false },
        })
        return
      }

      await prisma.$transaction(async (db) => {
        await db.transaction.create({
          data: {
            userId:      r.userId,
            walletId:    r.walletId,
            categoryId:  r.categoryId,
            recurringId: r.id,
            type:        r.type as "INCOME" | "EXPENSE",
            name:        r.name,
            amount:      r.amount,
            note:        r.note,
            date:        r.nextDueAt,
            currency:    r.wallet.currency,  // ← required field, sourced from wallet
          },
        })

        await db.wallet.update({
          where: { id: r.walletId },
          data: {
            balance: {
              [r.type === "INCOME" ? "increment" : "decrement"]: r.amount,
            },
          },
        })

        const nextOccurrenceCount = r.occurrenceCount + 1
        const nextDueAt           = advanceDate(r.nextDueAt, r.frequency, r.customDays)

        const willExpire =
          (r.maxOccurrences != null && nextOccurrenceCount >= r.maxOccurrences) ||
          (r.endDate        != null && nextDueAt > r.endDate)

        await db.recurringTransaction.update({
          where: { id: r.id },
          data: {
            occurrenceCount: nextOccurrenceCount,
            nextDueAt,
            isActive: !willExpire,
          },
        })
      })
    })
  )

  const failed = results.filter(r => r.status === "rejected")
  if (failed.length > 0) {
    console.error(`${failed.length} recurring transactions failed to process`, failed)
  }

  return {
    processed: due.length,
    failed:    failed.length,
  }
}