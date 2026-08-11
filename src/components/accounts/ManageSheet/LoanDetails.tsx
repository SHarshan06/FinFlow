// src/components/accounts/LoanDetails.tsx
"use client"

import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"
import type { SerializedAccount, AccountFormData } from "@/src/types/accounts"

// Add mode
interface LoanDetailsAddProps {
  isAdd: true
  formData: AccountFormData
  onFormChange: (key: keyof AccountFormData, value: string) => void
}

// Edit mode
interface LoanDetailsEditProps {
  isAdd?: false
  account: SerializedAccount
  onChange?: (key: keyof SerializedAccount, value: any) => void
}

type LoanDetailsProps = LoanDetailsAddProps | LoanDetailsEditProps

export function AccountLoanDetails(props: LoanDetailsProps) {
  const isAdd = props.isAdd === true

  const values = isAdd
    ? {
        bankName:      props.formData.bankName,
        accountNumber: props.formData.accountNumber,
        creditLimit:   props.formData.creditLimit,
      }
    : {
        bankName:      props.account.bankName      ?? "",
        accountNumber: props.account.accountNumber ?? "",
        creditLimit:   props.account.creditLimit   ? String(props.account.creditLimit) : "",
      }

  function handleChange(key: keyof AccountFormData, value: string) {
    if (isAdd) {
      props.onFormChange(key, value)
    } else {
      props.onChange?.(key as keyof SerializedAccount, value)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
        Loan Details
      </p>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Lender name</Label>
        <Input
          value={values.bankName}
          onChange={e => handleChange("bankName", e.target.value)}
          placeholder="e.g. DBS, OCBC, Standard Chartered"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Loan account number</Label>
        <Input
          value={values.accountNumber}
          onChange={e => handleChange("accountNumber", e.target.value)}
          placeholder="e.g. 1234567890"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Original loan amount</Label>
        <Input
          value={values.creditLimit}
          onChange={e => handleChange("creditLimit", e.target.value)}
          placeholder="e.g. 50000"
          type="number"
          min={0}
        />
        <p className="text-xs text-muted-foreground">
          The total amount borrowed, not the outstanding balance.
        </p>
      </div>
    </div>
  )
}