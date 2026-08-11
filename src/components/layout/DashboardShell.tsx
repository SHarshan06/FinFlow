// src/components/layout/DashboardShell.tsx
"use client"

import { AppSidebar } from "@/src/components/layout/AppSidebar"
import { SidebarInset, SidebarProvider } from "@/src/components/ui/sidebar"
import { TooltipProvider } from "@/src/components/ui/tooltip"
import { Toaster } from "@/src/components/ui/sonner"

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-1 flex-col">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
      <Toaster />
    </TooltipProvider>
  )
}