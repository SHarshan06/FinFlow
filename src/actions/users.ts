// src/actions/users.ts

"use server"

import { prisma } from "@/src/lib/prisma"
import { currentUser } from "@clerk/nextjs/server"
import { seedDefaultCategories } from "@/src/actions/categories"

export async function syncUser() {
  const clerkUser = await currentUser()
  if (!clerkUser) return null

  const email = clerkUser.emailAddresses[0]?.emailAddress
  if (!email) return null

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { clerkId: clerkUser.id },
        { email },
      ],
    },
  })

  if (existing) {
    // Update clerkId/email in case they changed, but don't re-seed
    return prisma.user.update({
      where: { id: existing.id },
      data: { clerkId: clerkUser.id, email },
    })
  }

  const user = await prisma.user.create({
    data: { clerkId: clerkUser.id, email },
  })

  await seedDefaultCategories(user.id)

  return user
}