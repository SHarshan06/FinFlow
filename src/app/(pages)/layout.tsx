// src/app/(pages)/layout.tsx
import { syncUser } from "@/src/actions/users"
import DashboardShell from "@/src/components/layout/DashboardShell"

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode
}) {
  await syncUser()
  return <DashboardShell>{children}</DashboardShell>
}