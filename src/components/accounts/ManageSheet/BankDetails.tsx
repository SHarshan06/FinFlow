"use client"

import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { BANK_ACCOUNT_TYPES } from "@/src/constants/accounts"
import type { SerializedAccount, AccountFormData, BankAccountType } from "@/src/types/accounts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"

interface AccountBankDetailsProps {
  account?: SerializedAccount
  onChange?: (key: keyof SerializedAccount, value: any) => void
  isAdd?: boolean
  formData?: AccountFormData
  onFormChange?: (key: keyof AccountFormData, value: string) => void
}

export function AccountBankDetails({
  account, onChange,
  isAdd, formData, onFormChange
}: AccountBankDetailsProps) {

  const bankName      = isAdd ? formData?.bankName      : account?.bankName      ?? ""
  const accountType   = isAdd ? formData?.accountType   : account?.accountType
  const accountNumber = isAdd ? formData?.accountNumber : account?.accountNumber ?? ""

  function handleBankName(v: string) {
    if (isAdd) onFormChange?.("bankName", v)
    else onChange?.("bankName", v)
  }

  function handleAccountType(v: BankAccountType) {
    if (isAdd) onFormChange?.("accountType", v)
    else onChange?.("accountType", v)
  }

  function handleAccountNumber(v: string) {
    if (isAdd) onFormChange?.("accountNumber", v)
    else onChange?.("accountNumber", v)
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold">{isAdd ? "Bank Details" : "Edit Bank Account"}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isAdd ? "Enter your bank account details" : "Update your bank account details"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Bank Name</Label>
          <Input
            placeholder="e.g. DBS, OCBC, Maybank"
            value={bankName ?? ""}
            onChange={(e) => handleBankName(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Last 4 Digits</Label>
          <Input
            placeholder="1234"
            maxLength={4}
            value={accountNumber ?? ""}
            onChange={(e) => handleAccountNumber(e.target.value.replace(/\D/g, ""))}
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Account Type</Label>
        <Select value={accountType ?? ""} onValueChange={(v) => handleAccountType(v as BankAccountType)}>
          <SelectTrigger className="text-sm w-full">
            <SelectValue placeholder="Select account type" />
          </SelectTrigger>
          <SelectContent>
            {BANK_ACCOUNT_TYPES.map((t) => (
              <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}