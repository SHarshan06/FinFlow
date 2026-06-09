import { Webhook } from "svix"
import { headers } from "next/headers"
import { WebhookEvent } from "@clerk/nextjs/server"
import { prisma } from "@/src/lib/prisma"
import { seedDefaultCategories } from "@/src/actions/categories"

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET
  if (!WEBHOOK_SECRET) throw new Error("Missing CLERK_WEBHOOK_SECRET")

  const headerPayload = await headers()
  const svix_id        = headerPayload.get("svix-id")
  const svix_timestamp = headerPayload.get("svix-timestamp")
  const svix_signature = headerPayload.get("svix-signature")

  if (!svix_id || !svix_timestamp || !svix_signature)
    return new Response("Missing svix headers", { status: 400 })

  let evt: WebhookEvent
  try {
    evt = new Webhook(WEBHOOK_SECRET).verify(JSON.stringify(await req.json()), {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent
  } catch {
    return new Response("Invalid webhook", { status: 400 })
  }

  switch (evt.type) {
    case "user.created": {
      const user = await prisma.user.create({
        data: {
          clerkId: evt.data.id,
          email:   evt.data.email_addresses[0].email_address,
        },
      })
      await seedDefaultCategories(user.id)
      break
    }

    case "user.updated":
      await prisma.user.update({
        where: { clerkId: evt.data.id },
        data:  { email: evt.data.email_addresses[0].email_address },
      })
      break

    case "user.deleted":
      if (evt.data.id) {
        await prisma.user.delete({ where: { clerkId: evt.data.id } })
      }
      break
  }

  return new Response("OK", { status: 200 })
}