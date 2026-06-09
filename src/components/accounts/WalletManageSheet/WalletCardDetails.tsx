"use client"

import { cn } from "@/src/lib/utils"
import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { Button } from "@/src/components/ui/button"
import { CARD_NETWORKS } from "@/src/constants/wallets"
import type { SerializedWallet, WalletFormData } from "@/src/types/wallets"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"

interface WalletCardDetailsProps {
  isCredit: boolean
  // edit mode — pass the wallet directly
  wallet?: SerializedWallet
  onChange?: (key: keyof SerializedWallet, value: any) => void
  // add mode
  isAdd?: boolean
  formData?: WalletFormData
  onFormChange?: (key: keyof WalletFormData, value: string) => void
}

export function WalletCardDetails({
  isCredit, wallet, onChange,
  isAdd, formData, onFormChange
}: WalletCardDetailsProps) {

  const network       = isAdd ? formData?.cardNetwork    : wallet?.cardNetwork
  const holderName    = isAdd ? formData?.cardholderName : wallet?.cardholderName ?? ""
  const lastFour      = isAdd ? formData?.lastFourDigits : wallet?.lastFourDigits  ?? ""
  const expiryMonth   = isAdd ? formData?.expiryMonth    : wallet?.expiryMonth ? String(wallet.expiryMonth) : ""
  const expiryYear    = isAdd ? formData?.expiryYear     : wallet?.expiryYear  ? String(wallet.expiryYear)  : ""
  const creditLimit   = isAdd ? formData?.creditLimit    : wallet?.creditLimit ? String(wallet.creditLimit) : ""
  const statementDay  = isAdd ? formData?.statementDay   : wallet?.statementDay  ? String(wallet.statementDay)  : ""
  const paymentDueDay = isAdd ? formData?.paymentDueDay  : wallet?.paymentDueDay ? String(wallet.paymentDueDay) : ""

  function handleNetwork(n: typeof CARD_NETWORKS[number]) {
    if (isAdd) onFormChange?.("cardNetwork", n)
    else onChange?.("cardNetwork", n)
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
        <div className="flex gap-2 flex-wrap">
          {CARD_NETWORKS.map((n) => (
            <Button
              key={n}
              variant="outline"
              size="sm"
              onClick={() => handleNetwork(n)}
              className={cn(network === n ? "!border-primary !bg-primary/10" : "text-muted-foreground")}
            >
              {n}
            </Button>
          ))}
        </div>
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

      <div className="grid grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Last 4 Digits</Label>
          <Input
            placeholder="1234"
            maxLength={4}
            value={lastFour ?? ""}
            onChange={(e) => handleLastFour(e.target.value.replace(/\D/g, ""))}
          />
        </div>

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