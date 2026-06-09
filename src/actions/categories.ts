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

export async function getCategories() {
  const user = await getDbUser()
  return prisma.category.findMany({
    where: { userId: user.id, isArchived: false },
    orderBy: [{ parentId: "asc" }, { name: "asc" }],
  })
}

export async function getCategoriesWithChildren() {
  const user = await getDbUser()
  return prisma.category.findMany({
    where: { userId: user.id, isArchived: false, parentId: null },
    include: {
      children: {
        where: { isArchived: false },
        orderBy: { name: "asc" },
      },
      _count: { select: { transactions: true } },
    },
    orderBy: { name: "asc" },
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

  return prisma.$transaction(async (tx) => {
    const created = await tx.category.create({
      data: {
        userId:   user.id,
        name:     data.name,
        icon:     data.icon     ?? null,
        color:    data.color    ?? null,
        type:     data.type,
        parentId: data.parentId ?? null,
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
  }>
) {
  const user = await getDbUser()

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Category not found")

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

export async function deleteCategory(id: string) {
  const user = await getDbUser()

  const existing = await prisma.category.findFirst({
    where: { id, userId: user.id },
  })
  if (!existing) throw new Error("Category not found")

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
    for (const cat of DEFAULT_CATEGORIES) {
      const parent = await tx.category.upsert({
        where:  { userId_name: { userId, name: cat.name } },
        update: { isSystem: true },
        create: {
          userId,
          name:     cat.name,
          icon:     cat.icon,
          color:    cat.color,
          type:     cat.type,
          isSystem: true,
        },
      })

      if (cat.children?.length) {
        for (const child of cat.children) {
          await tx.category.upsert({
            where:  { userId_name: { userId, name: child.name } },
            update: { isSystem: true, parentId: parent.id },
            create: {
              userId,
              name:     child.name,
              icon:     child.icon,
              color:    child.color,
              type:     child.type,
              parentId: parent.id,
              isSystem: true,
            },
          })
        }
      }
    }
  })
}