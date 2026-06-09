"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import type {
  BankAccountType,
  CardNetwork,
  CardType,
  WalletFormData,
  WalletType,
} from "@/src/types/wallets"
import { serializeWallet } from "@/src/lib/serializers"

// ─── Constants ────────────────────────────────────────────────────────────────

const CARD_WALLET_TYPES: WalletType[] = ["CREDIT_CARD", "DEBIT_CARD"]
const BANK_WALLET_TYPES: WalletType[] = ["BANK", "SAVINGS"]

const MAX_NAME_LENGTH       = 100
const MAX_ACCOUNT_NUM_LENGTH = 50
const VALID_EXPIRY_YEAR_MIN  = new Date().getFullYear()
const VALID_EXPIRY_YEAR_MAX  = VALID_EXPIRY_YEAR_MIN + 20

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

function isCardType(type: WalletType | ""): type is "CREDIT_CARD" | "DEBIT_CARD" {
  return CARD_WALLET_TYPES.includes(type as WalletType)
}

function isBankType(type: WalletType | ""): type is "BANK" | "SAVINGS" {
  return BANK_WALLET_TYPES.includes(type as WalletType)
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

async function writeAuditLog(
  userId: string,
  entity: string,
  entityId: string,
  action: "CREATE" | "UPDATE" | "DELETE",
  diff: object
) {
  await prisma.auditLog.create({
    data: { userId, entity, entityId, action, diff },
  })
}

async function getOwnedWallet(walletId: string, userId: string) {
  const wallet = await prisma.wallet.findFirst({
    where: { id: walletId, userId, deletedAt: null },
  })
  if (!wallet) throw new Error("Wallet not found")
  return wallet
}

function buildCardFields(data: WalletFormData) {
  if (!isCardType(data.type)) return {}
  if (!data.cardNetwork) throw new Error("Card network is required for card wallets")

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
    detailType:     "CARD"    as const,
    cardNetwork:    data.cardNetwork as CardNetwork,
    cardType:       (data.type === "CREDIT_CARD" ? "CREDIT" : "DEBIT") as CardType,
    lastFourDigits: sanitizeString(data.lastFourDigits, 4),
    expiryMonth,
    expiryYear,
    cardholderName: sanitizeString(data.cardholderName, MAX_NAME_LENGTH),
    creditLimit,
    statementDay:   parseDay(data.statementDay),
    paymentDueDay:  parseDay(data.paymentDueDay),
    // Clear bank fields
    bankName:      null,
    accountType:   null,
    accountNumber: null,
  }
}

function buildBankFields(data: WalletFormData) {
  if (!isBankType(data.type)) return {}
  if (!data.bankName) throw new Error("Bank name is required for bank wallets")

  return {
    detailType:    "BANK" as const,
    bankName:      sanitizeString(data.bankName, MAX_NAME_LENGTH),
    accountType:   (data.accountType as BankAccountType) || null,
    accountNumber: sanitizeString(data.accountNumber, MAX_ACCOUNT_NUM_LENGTH),
    // Clear card fields
    cardNetwork:    null,
    cardType:       null,
    lastFourDigits: null,
    expiryMonth:    null,
    expiryYear:     null,
    cardholderName: null,
    creditLimit:    null,
    statementDay:   null,
    paymentDueDay:  null,
  }
}

// ─── Actions ──────────────────────────────────────────────────────────────────

export async function getWallets() {
  const user = await getDbUser()

  const wallets = await prisma.wallet.findMany({
    where: { userId: user.id, deletedAt: null },
    orderBy: { sortOrder: "asc" },
  })

  return wallets.map(serializeWallet)
}

export async function createWallet(data: WalletFormData) {
  if (!data.type) throw new Error("Wallet type is required")

  const name = sanitizeString(data.name, MAX_NAME_LENGTH)
  if (!name) throw new Error("Wallet name is required")

  if (!data.currency) throw new Error("Currency is required")

  const user = await getDbUser()

  const highestOrder = await prisma.wallet.findFirst({
    where: { userId: user.id, deletedAt: null },
    orderBy: { sortOrder: "desc" },
    select: { sortOrder: true },
  })
  const sortOrder = (highestOrder?.sortOrder ?? -1) + 1

  const balance = data.balance ? parseFloat(data.balance) : 0
  if (isNaN(balance)) throw new Error("Balance must be a valid number")

  const typeFields = isCardType(data.type)
    ? buildCardFields(data)
    : isBankType(data.type)
      ? buildBankFields(data)
      : {}

  const wallet = await prisma.$transaction(async (tx) => {
    const created = await tx.wallet.create({
      data: {
        userId:      user.id,
        name,
        type:        data.type as WalletType,
        currency:    data.currency,
        balance,
        color:       sanitizeString(data.color, 20),
        isLiability: data.type === "CREDIT_CARD",
        sortOrder,
        ...typeFields,
      },
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Wallet",
        entityId: created.id,
        action:   "CREATE",
        diff:     { after: created },
      },
    })

    return created
  })

  return serializeWallet(wallet)
}

export async function updateWallet(
  walletId: string,
  data: Partial<WalletFormData & { isArchived?: boolean }>
) {
  const user = await getDbUser()
  const existing = await getOwnedWallet(walletId, user.id)

  const name = data.name !== undefined
    ? sanitizeString(data.name, MAX_NAME_LENGTH) ?? existing.name
    : existing.name

  const currency = data.currency || existing.currency

  const balance = data.balance !== undefined
    ? (() => {
        const b = parseFloat(data.balance)
        if (isNaN(b)) throw new Error("Balance must be a valid number")
        return b
      })()
    : undefined

  const effectiveType = (data.type as WalletType) || existing.type

  const typeFields = isCardType(effectiveType) && data.type
    ? buildCardFields({ ...data, type: effectiveType } as WalletFormData)
    : isBankType(effectiveType) && data.type
      ? buildBankFields({ ...data, type: effectiveType } as WalletFormData)
      : {}

  const isLiability = data.type !== undefined
    ? data.type === "CREDIT_CARD"
    : undefined

  const wallet = await prisma.$transaction(async (tx) => {
    const updated = await tx.wallet.update({
      where: { id: walletId, userId: user.id },
      data: {
        name,
        currency,
        color:       data.color !== undefined ? sanitizeString(data.color, 20) : undefined,
        balance,
        isArchived:  data.isArchived,
        isLiability,
        ...typeFields,
      },
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Wallet",
        entityId: walletId,
        action:   "UPDATE",
        diff: {
          before: existing,
          after:  updated,
        },
      },
    })

    return updated
  })

  return serializeWallet(wallet)
}

export async function reorderWallets(walletIds: string[]) {
  const user = await getDbUser()

  const deduplicated = [...new Set(walletIds)]

  // Verify all IDs belong to the user in one query
  const owned = await prisma.wallet.findMany({
    where: { id: { in: deduplicated }, userId: user.id, deletedAt: null },
    select: { id: true },
  })

  const ownedIds = new Set(owned.map((w) => w.id))
  const allOwned = deduplicated.every((id) => ownedIds.has(id))
  if (!allOwned) throw new Error("One or more wallets not found")

  await prisma.$transaction(
    deduplicated.map((id, i) =>
      prisma.wallet.update({
        where: { id, userId: user.id },
        data:  { sortOrder: i },
      })
    )
  )
}

export async function deleteWallet(walletId: string) {
  const user = await getDbUser()
  const wallet = await getOwnedWallet(walletId, user.id)

  const [activeTransactions, activeRecurring] = await Promise.all([
    prisma.transaction.count({
      where: { walletId, deletedAt: null },
    }),
    prisma.recurringTransaction.count({
      where: { walletId, isActive: true },
    }),
  ])

  if (activeTransactions > 0 || activeRecurring > 0) {
    throw new Error(
      "Cannot delete a wallet with existing transactions or active recurring entries. Archive it instead."
    )
  }

  await prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { id: walletId, userId: user.id },
      data:  { deletedAt: new Date() },
    })

    // Clear defaultWallet reference if this was the user's default
    if (user.defaultWalletId === walletId) {
      await tx.user.update({
        where: { id: user.id },
        data:  { defaultWalletId: null },
      })
    }

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Wallet",
        entityId: walletId,
        action:   "DELETE",
        diff:     { before: wallet },
      },
    })
  })
}