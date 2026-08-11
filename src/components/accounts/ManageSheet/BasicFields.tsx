"use client"

import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import type { AccountFormData } from "@/src/types/accounts"

interface AccountBasicFieldsProps {
  data:     Pick<AccountFormData, "name" | "balance" | "type">
  isCredit: boolean
  onChange: (key: keyof AccountFormData, value: string) => void
}

export function AccountBasicFields({ data, isCredit, onChange }: AccountBasicFieldsProps) {
  const isLoan = data.type === "LOAN"

  const nameField = (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">Account Name</Label>
      <Input
        placeholder="e.g. My Account"
        value={data.name}
        onChange={(e) => onChange("name", e.target.value)}
      />
    </div>
  )

  // Credit cards don't show a balance field — balance is derived from transactions
  if (isCredit) {
    return <div className="flex flex-col gap-3">{nameField}</div>
  }

  return (
    <div className="flex flex-col gap-3">
      {nameField}
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">{isLoan ? "Outstanding Balance" : "Balance"}</Label>
        <Input
          type="number"
          placeholder="0.00"
          value={data.balance}
          onChange={(e) => onChange("balance", e.target.value)}
        />
      </div>
    </div>
  )
}