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

// ─── Category settings screen ──────────────────────────────────────────────
// Groups now live in exactly one of two sections. "BOTH" is no longer an
// option for new groups, but if older data still has it, we fall it back
// into the Expense section rather than dropping it from the UI.

export type GroupType = CategoryWithChildren
export type ChildType = CategoryWithChildren["children"][number]

export type SectionType = Exclude<CategoryType, "BOTH">

export const SECTIONS: { type: SectionType; title: string }[] = [
  { type: "INCOME", title: "Income" },
  { type: "EXPENSE", title: "Expense" },
]

export function sectionOf(type: CategoryType): SectionType {
  return type === "INCOME" ? "INCOME" : "EXPENSE"
}