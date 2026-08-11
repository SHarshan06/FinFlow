"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { DEFAULT_CATEGORIES } from "@/src/lib/seeds"

async function getDbUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) throw new Error("Unauthorized")
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("User not found")
  return user
}

// Confirms a category exists and belongs to the given user. Used to validate
// parentId before create/update so you can't attach to someone else's (or a
// nonexistent) category.
async function requireCategory(categoryId: string, userId: string) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, userId },
  })
  if (!category) throw new Error("Parent category not found")
  return category
}

// Walks the ancestry chain starting at newParentId and throws if it ever
// reaches categoryId — i.e. if newParentId is categoryId itself or one of
// its descendants, which would create a cycle in the tree.
async function assertNoParentCycle(categoryId: string, newParentId: string) {
  if (categoryId === newParentId) {
    throw new Error("A category cannot be its own parent")
  }

  let currentId: string | null = newParentId
  const visited = new Set<string>()

  while (currentId) {
    if (currentId === categoryId) {
      throw new Error("Cannot set parent to one of this category's own descendants")
    }
    if (visited.has(currentId)) break // guard against a pre-existing corrupt chain
    visited.add(currentId)

    const parent: { parentId: string | null } | null = await prisma.category.findUnique({
      where: { id: currentId },
      select: { parentId: true },
    })
    currentId = parent?.parentId ?? null
  }
}

export async function getCategories() {
  const user = await getDbUser()
  return prisma.category.findMany({
    where: { userId: user.id, isArchived: false },
    orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }],
  })
}

export async function getCategoriesWithChildren() {
  const user = await getDbUser()
  return prisma.category.findMany({
    where: { userId: user.id, isArchived: false, parentId: null },
    include: {
      children: {
        where: { isArchived: false },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { transactions: true } },
    },
    orderBy: { sortOrder: "asc" },
  })
}

export async function getCategoryStats(id: string) {
  const user = await getDbUser()

  const [income, expenses, count] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId: user.id, categoryId: id, type: "INCOME", deletedAt: null },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId: user.id, categoryId: id, type: "EXPENSE", deletedAt: null },
      _sum: { amount: true },
    }),
    prisma.transaction.count({
      where: { userId: user.id, categoryId: id, deletedAt: null },
    }),
  ])

  return {
    totalIncome:      income._sum.amount?.toNumber()   ?? 0,
    totalExpenses:    expenses._sum.amount?.toNumber() ?? 0,
    transactionCount: count,
  }
}

export async function createCategory(data: {
  name: string
  icon?: string
  color?: string
  type: "INCOME" | "EXPENSE" | "BOTH"
  parentId?: string
}) {
  const user = await getDbUser()

  if (data.parentId) {
    await requireCategory(data.parentId, user.id)
  }

  return prisma.$transaction(async (tx) => {
    // Place new category at the end of its sibling group (same parentId scope)
    const lastSibling = await tx.category.findFirst({
      where: { userId: user.id, parentId: data.parentId ?? null },
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    })
    const nextSortOrder = (lastSibling?.sortOrder ?? -1) + 1

    const created = await tx.category.create({
      data: {
        userId:    user.id,
        name:      data.name,
        icon:      data.icon     ?? null,
        color:     data.color    ?? null,
        type:      data.type,
        parentId:  data.parentId ?? null,
        sortOrder: nextSortOrder,
      },
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Category",
        entityId: created.id,
        action:   "CREATE",
        diff:     { after: created },
      },
    })

    return created
  })
}

export async function updateCategory(
  id: string,
  data: Partial<{
    name: string
    icon: string
    color: string
    type: "INCOME" | "EXPENSE" | "BOTH"
    isArchived: boolean
    parentId: string | null
    sortOrder: number
  }>
) {
  const user = await getDbUser()

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Category not found")

  // Only re-validate parentId if it's actually changing
  if (data.parentId !== undefined && data.parentId !== existing.parentId) {
    if (data.parentId !== null) {
      await requireCategory(data.parentId, user.id)
      await assertNoParentCycle(id, data.parentId)
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.category.update({
      where: { id, userId: user.id },
      data,
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Category",
        entityId: id,
        action:   "UPDATE",
        diff:     { before: existing, after: updated },
      },
    })

    return updated
  })
}

export async function reorderCategories(
  orderedIds: string[],
  parentId: string | null
) {
  const user = await getDbUser()

  // Make sure every id actually belongs to this user + this group,
  // so a stray client-side id can't move someone else's category.
  const siblings = await prisma.category.findMany({
    where: { userId: user.id, parentId },
    select: { id: true },
  })
  const validIds = new Set(siblings.map((c) => c.id))
  if (orderedIds.some((id) => !validIds.has(id))) {
    throw new Error("Invalid category list for reorder")
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.category.update({
        where: { id, userId: user.id },
        data: { sortOrder: index },
      })
    )
  )
}

export async function deleteCategory(id: string) {
  const user = await getDbUser()

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Category not found")

  // Budget.categoryId cascades at the DB level — deleting the category would
  // silently wipe its budget history. Block deletion instead; user must
  // remove/reassign the budgets first.
  const activeBudgets = await prisma.budget.count({
    where: { categoryId: id, deletedAt: null },
  })
  if (activeBudgets > 0) {
    throw new Error(
      "Cannot delete a category with active budgets. Remove or reassign them first."
    )
  }

  return prisma.$transaction(async (tx) => {
    // Detach children so they aren't orphaned
    await tx.category.updateMany({
      where: { parentId: id, userId: user.id },
      data:  { parentId: null },
    })

    // Null out categoryId on transactions
    await tx.transaction.updateMany({
      where: { userId: user.id, categoryId: id },
      data:  { categoryId: null },
    })

    // Null out categoryId on transaction splits
    await tx.transactionSplit.updateMany({
      where: { categoryId: id },
      data:  { categoryId: null },
    })

    await tx.category.delete({
      where: { id, userId: user.id },
    })

    await tx.auditLog.create({
      data: {
        userId:   user.id,
        entity:   "Category",
        entityId: id,
        action:   "DELETE",
        diff:     { before: existing },
      },
    })
  })
}

export async function seedDefaultCategories(userId: string) {
  await prisma.$transaction(async (tx) => {
    // 1 round-trip: create every parent category, get their generated ids back
    const parents = await tx.category.createManyAndReturn({
      data: DEFAULT_CATEGORIES.map((cat, groupIndex) => ({
        userId,
        name:      cat.name,
        icon:      cat.icon,
        color:     cat.color,
        type:      cat.type,
        isSystem:  true,
        sortOrder: groupIndex,
      })),
    })

    const parentIdByName = new Map(parents.map(p => [p.name, p.id]))

    // 1 round-trip: create every child category, referencing the parent ids above
    const childRows = DEFAULT_CATEGORIES.flatMap(cat => {
      const parentId = parentIdByName.get(cat.name)!
      return (cat.children ?? []).map((child, childIndex) => ({
        userId,
        name:      child.name,
        icon:      child.icon,
        color:     child.color,
        type:      child.type,
        parentId,
        isSystem:  true,
        sortOrder: childIndex,
      }))
    })

    if (childRows.length > 0) {
      await tx.category.createMany({ data: childRows })
    }
  })
}