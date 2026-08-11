"use client"

import { LogOut, Settings } from "lucide-react"
import { useClerk, useUser } from "@clerk/nextjs"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/src/components/ui/avatar"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/src/components/ui/sidebar"
import { useRouter } from "next/navigation"

export function SidebarUser() {
  const { user } = useUser()
  const { signOut } = useClerk()
  const router = useRouter()

  if (!user) return null

  const username = user.username ?? "User"
  const email = user.primaryEmailAddress?.emailAddress ?? ""
  const avatar = user.imageUrl

  return (
    <SidebarMenu>
      <SidebarMenuItem className="pt-1">
        <SidebarMenuButton onClick={() => router.push("/settings")} size="md">
          <Settings />
          Settings
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem className="pt-1">
        <SidebarMenuButton onClick={() => signOut()} size="md">
          <LogOut />
          Log out
        </SidebarMenuButton>
      </SidebarMenuItem>
      <SidebarMenuItem  className="pt-2">
        <SidebarMenuButton size="lg" className="cursor-default hover:bg-transparent">
          <Avatar className="h-8 w-8 rounded-lg">
            <AvatarImage src={avatar} alt={username} />
            <AvatarFallback className="rounded-lg">
              {username.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-medium">
              {username.charAt(0).toUpperCase() + username.slice(1)}
            </span>
            <span className="truncate text-xs">{email}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}