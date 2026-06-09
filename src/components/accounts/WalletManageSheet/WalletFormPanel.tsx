"use client"

import * as React from "react"
import { ChevronLeft } from "lucide-react"
import { NEEDS_BANK_INFO } from "@/src/constants/wallets"
import type { SerializedWallet, WalletType } from "@/src/types/wallets"
import { WalletCard } from "@/src/components/accounts/WalletSharedComponents/WalletCard"
import { WalletCardDetails } from "./WalletCardDetails"
import { WalletBankDetails } from "./WalletBankDetails"
import { WalletAddType } from "./WalletAddType"
import { WalletColorPicker } from "./WalletColorPicker"
import { WalletBasicFields } from "./WalletBasicFields"
import { Separator } from "../../ui/separator"
import { Switch } from "../../ui/switch"
import { Label } from "../../ui/label"
import { walletToFormData, buildPreviewWallet } from "@/src/utils/wallet"
import { useWalletForm } from "@/src/hooks/use-wallet-form"
import { Button } from "../../ui/button"
import { updateWallet } from "@/src/actions/wallets"

type Mode = "add" | "edit"

interface WalletFormPanelProps {
  mode: Mode
  wallet?: SerializedWallet
  onChange?: (key: keyof SerializedWallet, value: any) => void
  onAdd?: (wallet: SerializedWallet) => void
  submitRef?: React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?: (valid: boolean) => void
}

export function WalletFormPanel({
  mode, wallet, onChange, onAdd,
  submitRef, onLoadingChange, onValidChange
}: WalletFormPanelProps) {
  const {
    addStep, setAddStep,
    formData, setFormData,
    handleChange, handleTypeSelect
  } = useWalletForm({ mode, wallet, onChange, onAdd, submitRef, onLoadingChange, onValidChange })

  const [archiving, setArchiving] = React.useState(false)

  const data       = mode      === "edit" ? walletToFormData(wallet!) : formData
  const isCard     = data.type === "CREDIT_CARD" || data.type === "DEBIT_CARD"
  const isCredit   = data.type === "CREDIT_CARD"
  const isArchived = wallet?.isArchived ?? false

  const handleArchiveToggle = async (checked: boolean) => {
    if (mode !== "edit" || !wallet) return
    setArchiving(true)
    try {
      await updateWallet(wallet.id, { isArchived: checked })
      onChange?.("isArchived", checked)
    } finally {
      setArchiving(false)
    }
  }

  if (mode === "add" && addStep === "type") {
    return (
      <div className="flex flex-col gap-4">
        <div className="mb-1">
          <p className="text-sm font-semibold">Add Account</p>
          <p className="text-xs text-muted-foreground mt-0.5">Choose the type of account to add.</p>
        </div>
        <WalletAddType value={formData.type} onChange={handleTypeSelect} />
      </div>
    )
  }

  const displayWallet = mode === "edit" ? wallet! : buildPreviewWallet(formData)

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

      <WalletCard wallet={displayWallet} className="pointer-events-none" />
      <WalletBasicFields data={data} isCredit={isCredit} onChange={handleChange} />
      <WalletColorPicker value={data.color} onChange={(color) => handleChange("color", color)} />

      {isCard && (
        <div className="flex flex-col gap-4">
          <Separator />
          {mode === "add" ? (
            <WalletCardDetails
              isCredit={isCredit}
              isAdd
              formData={formData}
              onFormChange={(key, value) => setFormData(prev => ({ ...prev, [key]: value }))}
            />
          ) : (
            // wallet passed directly — no walletDetail
            <WalletCardDetails
              isCredit={isCredit}
              wallet={wallet!}
              onChange={onChange}
            />
          )}
        </div>
      )}

      {NEEDS_BANK_INFO(data.type as WalletType) && (
        <div className="flex flex-col gap-4">
          <Separator />
          {mode === "add" ? (
            <WalletBankDetails
              isAdd
              formData={formData}
              onFormChange={(key, value) => setFormData(prev => ({ ...prev, [key]: value }))}
            />
          ) : (
            // wallet passed directly — no walletDetail
            <WalletBankDetails
              wallet={wallet!}
              onChange={onChange}
            />
          )}
        </div>
      )}
    </div>
  )
}