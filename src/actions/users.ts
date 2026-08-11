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

  // Match on clerkId only. Matching on email too would let a Clerk account
  // with a *different* clerkId but the same email silently take over an
  // existing user's row (and everything owned by it) via the update below.
  const existing = await prisma.user.findUnique({ where: { clerkId: clerkUser.id } })

  if (existing) {
    if (existing.email === email) {
      return existing // nothing changed, skip the write
    }
    return prisma.user.update({
      where: { id: existing.id },
      data: { email },
    })
  }

  const user = await prisma.user.create({ data: { clerkId: clerkUser.id, email } })
  await seedDefaultCategories(user.id)
  return user
}