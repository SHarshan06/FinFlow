// src/actions/recurring.ts
"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { serializeRecurring } from "@/src/lib/serializers"
import type { RecurringFrequency } from "../../generated/prisma/client"
import type { RecurringFormData } from "@/src/types/recurring"
import { advanceDate } from "../utils/recurring"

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

function isExpired(r: { endDate: Date | null; maxOccurrences: number | null; occurrenceCount: number }): boolean {
  if (r.endDate        && new Date() > r.endDate)                  return true
  if (r.maxOccurrences && r.occurrenceCount >= r.maxOccurrences)   // >= not >
    return true
  return false
}

async function requireAccount(accountId: string, userId: string, label = "Account") {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  })
  if (!account) throw new Error(`${label} not found or access denied`)
  return account
}

// Confirms a category belongs to the user, and — since a recurring
// transaction is always INCOME or EXPENSE — that the category's type
// isn't the opposite of the transaction's type (BOTH is always fine).
async function requireCategory(categoryId: string, userId: string, txType: "INCOME" | "EXPENSE") {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  })
  if (!category) throw new Error("Category not found or access denied")
  if (category.type !== "BOTH" && category.type !== txType) {
    throw new Error(`Category type does not match transaction type "${txType}"`)
  }
  return category
}

// Confirms a goal belongs to the user before it can be linked.
async function requireGoal(goalId: string, userId: string) {
  const goal = await prisma.goal.findFirst({
    where: { id: goalId, userId, deletedAt: null },
  })
  if (!goal) throw new Error("Goal not found or access denied")
  return goal
}

const RECURRING_INCLUDE = {
  account:  true,
  category: { include: { parent: true } },
  goal:     true,
  transactions: {
    where:   { deletedAt: null },
    orderBy: { date: "desc" as const },
    take:    10,
    select:  { id: true, date: true, name: true, amount: true },
  },
} as const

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
  if (!data.accountId) throw new Error("Account is required")
  if (!data.frequency) throw new Error("Frequency is required")
  if (!data.name)      throw new Error("Name is required")

  const user   = await getDbUser()
  const amount = parseFloat(data.amount)
  if (isNaN(amount) || amount <= 0) throw new Error("Invalid amount")

  await requireAccount(data.accountId, user.id)

  if (data.categoryId) {
    await requireCategory(data.categoryId, user.id, data.type as "INCOME" | "EXPENSE")
  }
  if (data.goalId) {
    await requireGoal(data.goalId, user.id)
  }

  const startDate = new Date(data.startDate)
  if (isNaN(startDate.getTime())) throw new Error("Invalid start date")

  const row = await prisma.$transaction(async (db) => {
    const created = await db.recurringTransaction.create({
      data: {
        userId:     user.id,
        accountId:  data.accountId,
        categoryId: data.categoryId || null,
        goalId:     data.goalId     || null,
        type:       data.type as "INCOME" | "EXPENSE",
        name:       data.name,
        amount,
        note:       data.note       || null,
        frequency:  data.frequency  as RecurringFrequency,
        customDays: data.customDays ? parseInt(data.customDays)    : null,
        startDate,
        endDate:    data.endDate    ? new Date(data.endDate)       : null,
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

  // Only re-validate categoryId if it's actually changing
  if (data.categoryId !== undefined && data.categoryId !== existing.categoryId) {
    if (data.categoryId) {
      await requireCategory(data.categoryId, user.id, existing.type as "INCOME" | "EXPENSE")
    }
  }

  // Only re-validate goalId if it's actually changing
  if (data.goalId !== undefined && data.goalId !== existing.goalId) {
    if (data.goalId) {
      await requireGoal(data.goalId, user.id)
    }
  }

  const row = await prisma.$transaction(async (db) => {
    const updated = await db.recurringTransaction.update({
      where: { id, userId: user.id },
      data: {
        ...(data.name !== undefined       && { name:       data.name }),
        ...(data.note !== undefined       && { note:       data.note || null }),
        ...(data.amount                   && { amount:     parseFloat(data.amount) }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId || null }),
        ...(data.goalId !== undefined     && { goalId:     data.goalId || null }),
        ...(data.frequency                && { frequency:  data.frequency as RecurringFrequency }),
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

export async function skipRecurringTransaction(id: string) {
  const user = await getDbUser()

  const existing = await prisma.recurringTransaction.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Recurring transaction not found")
  if (!existing.isActive) throw new Error("Cannot skip a paused recurring transaction")

  const nextDueAt = advanceDate(existing.nextDueAt, existing.frequency, existing.customDays)

  // If skipping pushes past the end date or occurrence cap, deactivate instead.
  const willExpire =
    (existing.maxOccurrences != null && existing.occurrenceCount >= existing.maxOccurrences) ||
    (existing.endDate != null && nextDueAt > existing.endDate)

  const row = await prisma.$transaction(async (db) => {
    const updated = await db.recurringTransaction.update({
      where: { id, userId: user.id },
      data: {
        nextDueAt,
        isActive: !willExpire,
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
          before: { nextDueAt: existing.nextDueAt },
          after:  { nextDueAt: updated.nextDueAt, isActive: updated.isActive },
        },
      },
    })

    return updated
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

// Arbitrary fixed key for the advisory lock — any 32-bit int works as long
// as it's unique to this job across the whole app.
const RECURRING_CRON_LOCK_KEY = 727_100_1

export async function processRecurringTransactions() {
  // Prevent two overlapping cron runs (e.g. a slow run + the next scheduled
  // tick) from double-processing the same due rows. pg_try_advisory_lock
  // returns false immediately instead of blocking if another run holds it.
  const [{ locked }] = await prisma.$queryRaw<{ locked: boolean }[]>`
    SELECT pg_try_advisory_lock(${RECURRING_CRON_LOCK_KEY}) AS locked
  `

  if (!locked) {
    console.warn("[processRecurring] Skipped — another run is already in progress.")
    return { processed: 0, failed: 0, skipped: true }
  }

  try {
    const due = await prisma.recurringTransaction.findMany({
      where: {
        isActive:  true,
        nextDueAt: { lte: new Date() },
        // Bug fix #2: don't fetch rows whose endDate has already passed
        OR: [
          { endDate: null },
          { endDate: { gt: new Date() } },
        ],
      },
      include: { account: true },
    })

    const results = await Promise.allSettled(
      due.map(async (r) => {
        // Bug fix #1: deactivate unsupported types instead of leaving them active
        if (r.type !== "INCOME" && r.type !== "EXPENSE") {
          console.warn(
            `[processRecurring] Deactivating recurring ${r.id} — unsupported type "${r.type}".`
          )
          await prisma.recurringTransaction.update({
            where: { id: r.id },
            data:  { isActive: false },
          })
          return
        }

        // Bug fix #3: use > instead of >= so the final occurrence is not skipped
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
              accountId:   r.accountId,
              categoryId:  r.categoryId,
              goalId:      r.goalId,
              recurringId: r.id,
              type:        r.type as "INCOME" | "EXPENSE",
              name:        r.name,
              amount:      r.amount,
              note:        r.note,
              date:        r.nextDueAt,
              status:      "PENDING",
            },
          })

          await db.account.update({
            where: { id: r.accountId },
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
              lastRunAt:       new Date(),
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
  } finally {
    // Always release, even if something above throws — otherwise the lock
    // stays held until the DB connection closes.
    await prisma.$queryRaw`SELECT pg_advisory_unlock(${RECURRING_CRON_LOCK_KEY})`
  }
}