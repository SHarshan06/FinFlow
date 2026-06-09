"use client"

import { useState } from "react"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/src/components/ui/sidebar"
import { GalleryVerticalEnd, PanelLeftClose, PanelLeftOpen } from "lucide-react"
import { ThemeToggle } from "@/src/components/layout/ThemeToggle"

export function SidebarLogo() {
  const [hovered, setHovered] = useState(false)
  const { toggleSidebar, open } = useSidebar()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <div className="flex items-center">
          <SidebarMenuButton
            size="lg"
            className="flex-1"
            onClick={toggleSidebar}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
          >
            <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              {hovered
                ? open
                  ? <PanelLeftClose className="size-4" />
                  : <PanelLeftOpen className="size-4" />
                : <GalleryVerticalEnd className="size-4" />
              }
            </div>
            {open && (
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold text-base">FinFlow</span>
                <span className="truncate text-xs text-muted-foreground">Smart money, simply managed</span>
              </div>
            )}
          </SidebarMenuButton>
          {open && <ThemeToggle />}
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}