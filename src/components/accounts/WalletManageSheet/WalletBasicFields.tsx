import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { CURRENCIES } from "@/src/constants/wallets"
import type { WalletFormData } from "@/src/types/wallets"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/src/components/ui/select"

interface WalletBasicFieldsProps {
  data: Pick<WalletFormData, "name" | "balance" | "currency">
  isCredit: boolean
  onChange: (key: keyof WalletFormData, value: string) => void
}

export function WalletBasicFields({ data, isCredit, onChange }: WalletBasicFieldsProps) {
  const currencySelect = (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">Currency</Label>
      <Select value={data.currency} onValueChange={(v) => onChange("currency", v)}>
        <SelectTrigger className="text-sm w-full"><SelectValue /></SelectTrigger>
        <SelectContent>
          {CURRENCIES.map((c) => ( <SelectItem key={c} value={c}>{c}</SelectItem> ))}
        </SelectContent>
      </Select>
    </div>
  )

  const nameField = (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">Wallet Name</Label>
      <Input 
				placeholder="e.g. My Wallet" 
				value={data.name} 
				onChange={(e) => onChange("name", e.target.value)}
			/>
    </div>
  )

  if (isCredit) {
    return (
      <div className="grid grid-cols-2 gap-3"> {nameField} {currencySelect} </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {nameField}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">Balance</Label>
          <Input 
						type="number" 
						placeholder="0.00" 
						value={data.balance} 
						onChange={(e) => onChange("balance", e.target.value)}
					/>
        </div>
        {currencySelect}
      </div>
    </div>
  )
}