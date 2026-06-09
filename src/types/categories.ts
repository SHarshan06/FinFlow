// src/types/categories.ts
import type { Category as PrismaCategory } from "../../generated/prisma/client"

export type CategoryType = "INCOME" | "EXPENSE" | "BOTH"

export type CategoryWithParent = PrismaCategory & {
  parent?: PrismaCategory | null
}

export type Category = PrismaCategory & {
  totalAmount?: number
  _count?: { transactions: number }
}

export type CategoryWithStats = Category & {
  _count: { transactions: number }
  totalSpent?: number
}

export type CategoryWithChildren = PrismaCategory & {
  children: PrismaCategory[]
  _count: { transactions: number }
}