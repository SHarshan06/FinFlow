"use client"

import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { cn } from "@/src/lib/utils"
import { BANK_ACCOUNT_TYPES } from "@/src/constants/wallets"
import type { SerializedWallet, WalletFormData, BankAccountType } from "@/src/types/wallets"
import { Button } from "../../ui/button"

interface WalletBankDetailsProps {
  // edit mode — pass the wallet directly
  wallet?: SerializedWallet
  onChange?: (key: keyof SerializedWallet, value: any) => void
  // add mode
  isAdd?: boolean
  formData?: WalletFormData
  onFormChange?: (key: keyof WalletFormData, value: string) => void
}

export function WalletBankDetails({
  wallet, onChange,
  isAdd, formData, onFormChange
}: WalletBankDetailsProps) {

  const bankName      = isAdd ? formData?.bankName      : wallet?.bankName      ?? ""
  const accountType   = isAdd ? formData?.accountType   : wallet?.accountType
  const accountNumber = isAdd ? formData?.accountNumber : wallet?.accountNumber ?? ""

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
        <div className="flex gap-2 flex-wrap">
          {BANK_ACCOUNT_TYPES.map((t) => (
            <Button
              variant="outline"
              size="sm"
              key={t.value}
              onClick={() => handleAccountType(t.value)}
              className={cn(accountType === t.value ? "!border-primary !bg-primary/10" : "text-muted-foreground")}
            >
              {t.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  )
}