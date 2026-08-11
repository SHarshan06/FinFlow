"use client"

import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { CARD_NETWORKS } from "@/src/constants/accounts"
import type { SerializedAccount, AccountFormData } from "@/src/types/accounts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"

interface AccountCardDetailsProps {
  isCredit: boolean
  account?: SerializedAccount
  onChange?: (key: keyof SerializedAccount, value: any) => void
  isAdd?: boolean
  formData?: AccountFormData
  onFormChange?: (key: keyof AccountFormData, value: string) => void
}

export function AccountCardDetails({
  isCredit, account, onChange,
  isAdd, formData, onFormChange
}: AccountCardDetailsProps) {

  const network       = isAdd ? formData?.cardNetwork    : account?.cardNetwork
  const holderName    = isAdd ? formData?.cardholderName : account?.cardholderName ?? ""
  const lastFour      = isAdd ? formData?.lastFourDigits : account?.lastFourDigits  ?? ""
  const expiryMonth   = isAdd ? formData?.expiryMonth    : account?.expiryMonth ? String(account.expiryMonth) : ""
  const expiryYear    = isAdd ? formData?.expiryYear     : account?.expiryYear  ? String(account.expiryYear)  : ""
  const creditLimit   = isAdd ? formData?.creditLimit    : account?.creditLimit ? String(account.creditLimit) : ""
  const statementDay  = isAdd ? formData?.statementDay   : account?.statementDay  ? String(account.statementDay)  : ""
  const paymentDueDay = isAdd ? formData?.paymentDueDay  : account?.paymentDueDay ? String(account.paymentDueDay) : ""

  function handleNetwork(v: string) {
    if (isAdd) onFormChange?.("cardNetwork", v)
    else onChange?.("cardNetwork", v)
  }

  function handleHolderName(v: string) {
    if (isAdd) onFormChange?.("cardholderName", v)
    else onChange?.("cardholderName", v)
  }

  function handleLastFour(v: string) {
    if (isAdd) onFormChange?.("lastFourDigits", v)
    else onChange?.("lastFourDigits", v)
  }

  function handleExpiryMonth(v: string) {
    if (isAdd) onFormChange?.("expiryMonth", v)
    else onChange?.("expiryMonth", parseInt(v))
  }

  function handleExpiryYear(v: string) {
    if (isAdd) onFormChange?.("expiryYear", v)
    else onChange?.("expiryYear", parseInt(v))
  }

  function handleCreditLimit(v: string) {
    if (isAdd) onFormChange?.("creditLimit", v)
    else onChange?.("creditLimit", v === "" ? null : Number(v))
  }

  function handleStatementDay(v: string) {
    if (isAdd) onFormChange?.("statementDay", v)
    else onChange?.("statementDay", v === "" ? null : parseInt(v))
  }

  function handlePaymentDueDay(v: string) {
    if (isAdd) onFormChange?.("paymentDueDay", v)
    else onChange?.("paymentDueDay", v === "" ? null : parseInt(v))
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-sm font-semibold">{isAdd ? "Card Details" : "Edit Card Details"}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isAdd ? "Enter your card information" : "Update your card information"}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Cardholder Name</Label>
        <Input
          placeholder="As shown on card"
          value={holderName ?? ""}
          onChange={(e) => handleHolderName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Card Network</Label>
        <Select value={network ?? ""} onValueChange={handleNetwork}>
          <SelectTrigger className="text-sm w-full">
            <SelectValue placeholder="Select card network" />
          </SelectTrigger>
          <SelectContent>
            {CARD_NETWORKS.map((n) => (
              <SelectItem key={n} value={n}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Last 4 Digits</Label>
        <Input
          placeholder="1234"
          maxLength={4}
          value={lastFour ?? ""}
          onChange={(e) => handleLastFour(e.target.value.replace(/\D/g, ""))}
        />
      </div>

      {isCredit && (
        <>
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs">Credit Limit (Optional)</Label>
            <Input
              placeholder="e.g. 5000"
              type="number"
              value={creditLimit ?? ""}
              onChange={(e) => handleCreditLimit(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Statement Day</Label>
              <Select value={statementDay ?? ""} onValueChange={handleStatementDay}>
                <SelectTrigger className="text-sm w-full"><SelectValue placeholder="Day" /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs">Payment Due Day</Label>
              <Select value={paymentDueDay ?? ""} onValueChange={handlePaymentDueDay}>
                <SelectTrigger className="text-sm w-full"><SelectValue placeholder="Day" /></SelectTrigger>
                <SelectContent>
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
                    <SelectItem key={d} value={String(d)}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Expiry Month</Label>
          <Select value={String(expiryMonth ?? "")} onValueChange={handleExpiryMonth}>
            <SelectTrigger className="text-sm w-full"><SelectValue placeholder="MM" /></SelectTrigger>
            <SelectContent>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <SelectItem key={m} value={String(m)}>{String(m).padStart(2, "0")}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Expiry Year</Label>
          <Select value={String(expiryYear ?? "")} onValueChange={handleExpiryYear}>
            <SelectTrigger className="text-sm w-full"><SelectValue placeholder="YYYY" /></SelectTrigger>
            <SelectContent>
              {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i).map((y) => (
                <SelectItem key={y} value={String(y)}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}