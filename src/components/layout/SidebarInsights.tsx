"use client"

import { usePathname } from "next/navigation"
import { LayoutDashboard, BarChart2, Map, Calendar, Target, WalletCards, CreditCard } from "lucide-react"
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/src/components/ui/sidebar"
import Link from "next/link"

const navItems = [
  { title: "Dashboard",    url: "/dashboard",    icon: LayoutDashboard },
  { title: "Transactions", url: "/transactions", icon: CreditCard      },
  { title: "Accounts",     url: "/accounts",     icon: WalletCards     },
  { title: "Budgets",      url: "/budgets",      icon: Map             },
  { title: "Recurring",    url: "/recurring",    icon: Calendar        },
  { title: "Goals",        url: "/goals",        icon: Target          },
  { title: "Analytics",    url: "/analytics",    icon: BarChart2       },
]

export function SidebarInsights() {
  const pathname = usePathname()

  return (
    <SidebarGroup>
      <SidebarMenu>
        {navItems.map((item) => (
          <SidebarMenuItem key={item.title} className="pt-1">
            <SidebarMenuButton
              tooltip={item.title}
              isActive={pathname === item.url}
              asChild
              size="md"
            >
              <Link href={item.url}>
                <item.icon />
                <span>{item.title}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}