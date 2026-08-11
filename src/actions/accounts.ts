"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import type {
  BankAccountType,
  CardNetwork,
  CardType,
  AccountFormData,
  AccountType,
} from "@/src/types/accounts"
import { serializeAccount } from "@/src/lib/serializers"

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD_ACCOUNT_TYPES: AccountType[] = ["CREDIT_CARD", "DEBIT_CARD"]
const BANK_ACCOUNT_TYPES: AccountType[] = ["BANK", "SAVINGS", "LOAN"]

const MAX_NAME_LENGTH        = 100
const MAX_ACCOUNT_NUM_LENGTH = 50
const VALID_EXPIRY_YEAR_MIN  = new Date().getFullYear()
const VALID_EXPIRY_YEAR_MAX  = VALID_EXPIRY_YEAR_MIN + 20

const AUDIT_REDACT_FIELDS = ["accountNumber", "cardholderName", "lastFourDigits"] as const

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getDbUser() {
  let clerkId: string | null
  try {
    const session = await auth()
    clerkId = session.userId
  } catch {
    throw new Error("Unauthorized")
  }

  if (!clerkId) throw new Error("Unauthorized")

  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("Unauthorized")

  return user
}

function isCardType(type: AccountType | ""): type is "CREDIT_CARD" | "DEBIT_CARD" {
  return CARD_ACCOUNT_TYPES.includes(type as AccountType)
}

function isBankType(type: AccountType | ""): type is "BANK" | "SAVINGS" | "LOAN" {
  return BANK_ACCOUNT_TYPES.includes(type as AccountType)
}

function sanitizeString(value: string | undefined, maxLength: number): string | null {
  if (!value) return null
  return value.trim().slice(0, maxLength) || null
}

function parsePositiveFloat(value: string | undefined): number | null {
  if (!value) return null
  const parsed = parseFloat(value)
  return isNaN(parsed) || parsed <= 0 ? null : parsed
}

function parseDay(value: string | undefined): number | null {
  if (!value) return null
  const parsed = parseInt(value, 10)
  return isNaN(parsed) || parsed < 1 || parsed > 31 ? null : parsed
}

async function getOwnedAccount(accountId: string, userId: string) {
  const account = await prisma.account.findFirst({
    where: { id: accountId, userId, deletedAt: null },
  })
  if (!account) throw new Error("Account not found")
  return account
}

// Strips sensitive fields (account numbers, cardholder names, card digits)
// before a row is written into AuditLog.diff.
function redactForAudit<T extends Record<string, unknown>>(account: T): T {
  const redacted = { ...account }
  for (const field of AUDIT_REDACT_FIELDS) {
    if (redacted[field]) (redacted as Record<string, unknown>)[field] = "REDACTED"
  }
  return redacted
}

// Builds the type-specific (card/bank) fields for an account, validating
// and nulling out the fields that don't apply to the given type.
function buildTypeFields(data: AccountFormData) {
  const empty = {
    cardNetwork:    null,
    cardType:       null,
    lastFourDigits: null,
    expiryMonth:    null,
    expiryYear:     null,
    cardholderName: null,
    statementDay:   null,
    paymentDueDay:  null,
    bankName:       null,
    accountType:    null,
    accountNumber:  null,
    creditLimit:    null as number | null,
  }

  if (isCardType(data.type)) {
    if (!data.cardNetwork) throw new Error("Card network is required for card accounts")

    const expiryMonth = data.expiryMonth ? parseInt(data.expiryMonth, 10) : null
    const expiryYear  = data.expiryYear  ? parseInt(data.expiryYear, 10)  : null

    if (expiryMonth !== null && (expiryMonth < 1 || expiryMonth > 12)) {
      throw new Error("Expiry month must be between 1 and 12")
    }
    if (expiryYear !== null && (expiryYear < VALID_EXPIRY_YEAR_MIN || expiryYear > VALID_EXPIRY_YEAR_MAX)) {
      throw new Error("Expiry year is invalid")
    }

    const creditLimit = parsePositiveFloat(data.creditLimit)
    if (data.creditLimit && creditLimit === null) {
      throw new Error("Credit limit must be a positive number")
    }

    return {
      ...empty,
      detailType:     "CARD" as const,
      cardNetwork:    data.cardNetwork as CardNetwork,
      cardType:       (data.type === "CREDIT_CARD" ? "CREDIT" : "DEBIT") as CardType,
      lastFourDigits: sanitizeString(data.lastFourDigits, 4),
      expiryMonth,
      expiryYear,
      cardholderName: sanitizeString(data.cardholderName, MAX_NAME_LENGTH),
      creditLimit,
      statementDay:   parseDay(data.statementDay),
      paymentDueDay:  parseDay(data.paymentDueDay),
    }
  }

  if (isBankType(data.type)) {
    const isLoan = data.type === "LOAN"
    if (!isLoan && !data.bankName) throw new Error("Bank name is required for bank accounts")

    return {
      ...empty,
      detailType:    "BANK" as const,
      bankName:      sanitizeString(data.bankName, MAX_NAME_LENGTH),
      accountType:   (data.accountType as BankAccountType) || null,
      accountNumber: sanitizeString(data.accountNumber, MAX_ACCOUNT_NUM_LENGTH),
      creditLimit:   isLoan ? (parsePositiveFloat(data.creditLimit) ?? null) : null,
    }
  }

  return {}
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export async function getAccounts() {
  const user = await getDbUser()

  const accounts = await prisma.account.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { sortOrder: "asc" },
  })

  return accounts.map(serializeAccount)
}

export async function getAccountById(accountId: string) {
  const user = await getDbUser()
  const account = await getOwnedAccount(accountId, user.id)
  return serializeAccount(account)
}

export async function createAccount(data: AccountFormData) {
  if (!data.type) throw new Error("Account type is required")

  const name = sanitizeString(data.name, MAX_NAME_LENGTH)
  if (!name) throw new Error("Account name is required")

  const user = await getDbUser()

  const highestOrder = await prisma.account.findFirst({
    where: { userId: user.id, deletedAt: null },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  })
  const sortOrder = (highestOrder?.sortOrder ?? -1) + 1

  const balance = data.balance ? parseFloat(data.balance) : 0
  if (isNaN(balance)) throw new Error("Balance must be a valid number")

  const typeFields = buildTypeFields(data)

  const account = await prisma.$transaction(async (tx) => {
    const created = await tx.account.create({
      data: {
        userId:      user.id,
        name,
        type:        data.type as AccountType,
        balance,
        color:       sanitizeString(data.color, 20),
        isLiability: data.type === "CREDIT_CARD" || data.type === "LOAN",
        sortOrder,
        ...typeFields,
      },
    })

    // Create opening balance transaction so balance isn't unexplained
    if (balance !== 0) {
      const isLiability = data.type === "CREDIT_CARD" || data.type === "LOAN"
      const txType      = isLiability ? "EXPENSE" : "INCOME"

      await tx.transaction.create({
        data: {
          userId:    user.id,
          accountId: created.id,
          type:      txType,
          name:      "Opening Balance",
          amount:    Math.abs(balance),
          date:      new Date(),
          status:    "REVIEWED",
        },
      })
    }

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Account",
        entityId: created.id,
        action:   "CREATE",
        diff:     { after: redactForAudit(created) },
      },
    })

    return created
  })

  return serializeAccount(account)
}

export async function updateAccount(
  accountId: string,
  data: Partial<AccountFormData & { isArchived?: boolean }>
) {
  const user = await getDbUser()
  const existing = await getOwnedAccount(accountId, user.id)

  const name = data.name !== undefined
    ? sanitizeString(data.name, MAX_NAME_LENGTH) ?? existing.name
    : existing.name

  const balance = data.balance !== undefined
    ? (() => {
        const b = parseFloat(data.balance)
        if (isNaN(b)) throw new Error("Balance must be a valid number")
        return b
      })()
    : undefined

  const effectiveType = (data.type as AccountType) || existing.type

  const typeFields = data.type
    ? buildTypeFields({ ...data, type: effectiveType } as AccountFormData)
    : {}

  const isLiability = data.type !== undefined
    ? data.type === "CREDIT_CARD" || data.type === "LOAN"
    : undefined

  const account = await prisma.$transaction(async (tx) => {
    const updated = await tx.account.update({
      where: { id: accountId, userId: user.id },
      data: {
        name,
        color:      data.color !== undefined ? sanitizeString(data.color, 20) : undefined,
        balance,
        isArchived: data.isArchived,
        isLiability,
        ...typeFields,
      },
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Account",
        entityId: accountId,
        action:   "UPDATE",
        diff: {
          before: redactForAudit(existing),
          after:  redactForAudit(updated),
        },
      },
    })

    return updated
  })

  return serializeAccount(account)
}

// ─── Reorder ──────────────────────────────────────────────────────────────────
// Uses raw SQL to update sortOrder without triggering @updatedAt.
// updatedAt should reflect actual account data changes, not UI reordering.

export async function reorderAccounts(accountIds: string[]) {
  const user = await getDbUser()

  const deduplicated = [...new Set(accountIds)]

  const owned = await prisma.account.findMany({
    where: { id: { in: deduplicated }, userId: user.id, deletedAt: null },
    select: { id: true },
  })

  const ownedIds = new Set(owned.map((a) => a.id))
  const allOwned = deduplicated.every((id) => ownedIds.has(id))
  if (!allOwned) throw new Error("One or more accounts not found")

  await prisma.$transaction(
    deduplicated.map((id, i) =>
      prisma.$executeRaw`
        UPDATE "Account"
        SET "sortOrder" = ${i}
        WHERE "id" = ${id} AND "userId" = ${user.id}
      `
    )
  )
}

// ─── Delete ───────────────────────────────────────────────────────────────────
// Soft deletes the account. Hard blocks deletion if active transactions or
// recurring entries exist — user must archive instead.

export async function deleteAccount(accountId: string) {
  const user = await getDbUser()
  const account = await getOwnedAccount(accountId, user.id)

  const [activeTransactions, activeRecurring] = await Promise.all([
    prisma.transaction.count({ where: { accountId, deletedAt: null } }),
    prisma.recurringTransaction.count({ where: { accountId, isActive: true } }),
  ])

  if (activeTransactions > 0 || activeRecurring > 0) {
    throw new Error(
      "Cannot delete an account with existing transactions or active recurring entries. Archive it instead."
    )
  }

  await prisma.$transaction(async (tx) => {
    await tx.account.update({
      where: { id: accountId, userId: user.id },
      data:  { deletedAt: new Date() },
    })

    if (user.defaultAccountId === accountId) {
      await tx.user.update({
        where: { id: user.id },
        data:  { defaultAccountId: null },
      })
    }

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Account",
        entityId: accountId,
        action:   "DELETE",
        diff:     { before: redactForAudit(account) },
      },
    })
  })
}