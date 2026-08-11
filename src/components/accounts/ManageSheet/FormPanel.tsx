"use client"

import * as React from "react"
import { ChevronLeft } from "lucide-react"
import { NEEDS_BANK_INFO, NEEDS_LOAN_INFO } from "@/src/constants/accounts"
import type { SerializedAccount, AccountType } from "@/src/types/accounts"
import { AccountRowPreview } from "../SharedComponents/AccountRow"
import { AccountCardDetails } from "./CardDetails"
import { AccountBankDetails } from "./BankDetails"
import { AccountLoanDetails } from "./LoanDetails"
import { AccountAddType } from "./AddType"
import { AccountColorPicker } from "./ColorPicker"
import { AccountBasicFields } from "./BasicFields"
import { Separator } from "../../ui/separator"
import { Switch } from "../../ui/switch"
import { Label } from "../../ui/label"
import { accountToFormData } from "@/src/utils/accounts"
import { useAccountForm } from "@/src/hooks/use-account-form"
import { Button } from "../../ui/button"
import { updateAccount } from "@/src/actions/accounts"

type Mode = "add" | "edit"

interface AccountFormPanelProps {
  mode: Mode
  account?: SerializedAccount
  onChange?: (key: keyof SerializedAccount, value: any) => void
  onAdd?: (account: SerializedAccount) => void
  submitRef?: React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?: (valid: boolean) => void
}

export function AccountFormPanel({
  mode, account, onChange, onAdd,
  submitRef, onLoadingChange, onValidChange
}: AccountFormPanelProps) {
  const {
    addStep, setAddStep,
    formData, setFormData,
    handleChange, handleTypeSelect
  } = useAccountForm({ mode, account, onChange, onAdd, submitRef, onLoadingChange, onValidChange })

  const [archiving, setArchiving] = React.useState(false)

  const data     = mode === "edit" ? accountToFormData(account!) : formData
  const isCard   = data.type === "CREDIT_CARD" || data.type === "DEBIT_CARD"
  const isCredit = data.type === "CREDIT_CARD"
  const isArchived = account?.isArchived ?? false

  const handleArchiveToggle = async (checked: boolean) => {
    if (mode !== "edit" || !account) return
    setArchiving(true)
    try {
      await updateAccount(account.id, { isArchived: checked })
      onChange?.("isArchived", checked)
    } finally {
      setArchiving(false)
    }
  }

  if (mode === "add" && addStep === "type") {
    return (
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-sm font-semibold">Add Account</p>
          <p className="text-xs text-muted-foreground mt-0.5">Choose the type of account to add.</p>
        </div>
        <AccountAddType value={formData.type} onChange={handleTypeSelect} />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        {mode === "add" && (
          <Button variant="ghost" size="icon-sm" onClick={() => setAddStep("type")}>
            <ChevronLeft />
          </Button>
        )}
        <div className="flex-1">
          <p className="text-sm font-semibold">{mode === "edit" ? "Edit Account" : "Add Account"}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {mode === "edit" ? "Edit your account details here." : "Fill in your account details."}
          </p>
        </div>

        {mode === "edit" && (
          <div className="flex items-center gap-2 shrink-0">
            <Label
              htmlFor="archive-toggle"
              className="text-xs text-muted-foreground cursor-pointer select-none"
            >
              {isArchived ? "Archived" : "Active"}
            </Label>
            <Switch
              id="archive-toggle"
              checked={isArchived}
              onCheckedChange={handleArchiveToggle}
              disabled={archiving}
            />
          </div>
        )}
      </div>

      <AccountRowPreview formData={data} account={account} mode={mode} />

      <AccountBasicFields data={data} isCredit={isCredit} onChange={handleChange} />
      <AccountColorPicker value={data.color} onChange={(color) => handleChange("color", color)} />

      {isCard && (
        <div className="flex flex-col gap-4">
          <Separator />
          {mode === "add" ? (
            <AccountCardDetails
              isCredit={isCredit}
              isAdd
              formData={formData}
              onFormChange={(key, value) => setFormData(prev => ({ ...prev, [key]: value }))}
            />
          ) : (
            <AccountCardDetails
              isCredit={isCredit}
              account={account!}
              onChange={onChange}
            />
          )}
        </div>
      )}

      {NEEDS_BANK_INFO(data.type as AccountType) && !NEEDS_LOAN_INFO(data.type as AccountType) && (
        <div className="flex flex-col gap-4">
          <Separator />
          {mode === "add" ? (
            <AccountBankDetails
              isAdd
              formData={formData}
              onFormChange={(key, value) => setFormData(prev => ({ ...prev, [key]: value }))}
            />
          ) : (
            <AccountBankDetails account={account!} onChange={onChange} />
          )}
        </div>
      )}

      {NEEDS_LOAN_INFO(data.type as AccountType) && (
        <div className="flex flex-col gap-4">
          <Separator />
          {mode === "add" ? (
            <AccountLoanDetails
              isAdd
              formData={formData}
              onFormChange={(key, value) => setFormData(prev => ({ ...prev, [key]: value }))}
            />
          ) : (
            <AccountLoanDetails account={account!} onChange={onChange} />
          )}
        </div>
      )}
    </div>
  )
}