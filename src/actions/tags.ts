"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"

async function getDbUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) throw new Error("Unauthorized")
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("User not found")
  return user
}

export async function getTags() {
  const user = await getDbUser()
  return prisma.tag.findMany({
    where:   { userId: user.id, isArchived: false },
    orderBy: { name: "asc" },
  })
}

export async function createTag(data: { name: string; color?: string }) {
  const user = await getDbUser()
  const name = data.name.trim().slice(0, 50)
  if (!name) throw new Error("Tag name is required")

  return prisma.tag.create({
    data: { userId: user.id, name, color: data.color ?? null },
  })
}

export async function updateTag(id: string, data: { name?: string; color?: string }) {
  const user = await getDbUser()

  const tag = await prisma.tag.findFirst({ where: { id, userId: user.id } })
  if (!tag) throw new Error("Tag not found")

  return prisma.tag.update({
    where: { id },
    data: {
      ...(data.name  !== undefined && { name:  data.name.trim().slice(0, 50) }),
      ...(data.color !== undefined && { color: data.color }),
    },
  })
}

export async function deleteTag(id: string) {
  const user = await getDbUser()

  const tag = await prisma.tag.findFirst({ where: { id, userId: user.id } })
  if (!tag) throw new Error("Tag not found")

  // Hard delete — TransactionTag rows cascade via schema
  await prisma.tag.delete({ where: { id } })
}

export async function archiveTag(id: string) {
  const user = await getDbUser()

  const tag = await prisma.tag.findFirst({ where: { id, userId: user.id } })
  if (!tag) throw new Error("Tag not found")

  return prisma.tag.update({
    where: { id },
    data:  { isArchived: true },
  })
}