"use client"

import { AccountIcon } from "@/src/components/accounts/SharedComponents/AccountIcon"
import { formatCurrency } from "@/src/constants/accounts"
import { ChevronRight } from "lucide-react"
import type { AccountFormData, SerializedAccount, AccountType } from "@/src/types/accounts"
import { buildPreviewAccount } from "@/src/utils/accounts"

interface AccountRowPreviewProps {
  formData: AccountFormData
  account?: SerializedAccount
  mode: "add" | "edit"
}

export function AccountRowPreview({ formData, account, mode }: AccountRowPreviewProps) {
  const preview = mode === "edit" ? account! : buildPreviewAccount(formData)
  const balance = preview.balance

  return (
    <div className="rounded-lg border bg-card overflow-hidden border-l-2 border-l-primary">
      <div className="flex items-center px-3 py-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <AccountIcon
            type={preview.type as AccountType}
            color={preview.color ?? "#6366f1"}
            size="xs"
          />

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground truncate leading-snug">
              {formData.name || "New Account"}
            </p>
            <p className="text-xs text-muted-foreground leading-snug">
              {preview.type.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-1.5">
            <p className={`text-sm font-semibold font-mono leading-snug ${
              Number(balance) < 0 ? "text-destructive" : "text-foreground"
            }`}>
              {formatCurrency(Number(balance))}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}