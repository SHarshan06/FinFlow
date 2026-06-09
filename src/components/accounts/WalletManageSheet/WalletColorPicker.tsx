import { cn } from "@/src/lib/utils"
import { COLORS } from "@/src/constants/wallets"
import { Label } from "../../ui/label"
import { Button } from "../../ui/button"

interface WalletColorPickerProps {
  value: string
  onChange: (color: string) => void
}

export function WalletColorPicker({ value, onChange }: WalletColorPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs">Color</Label>
      <div className="flex justify-between flex-wrap">
        {COLORS.map((c) => (
          <Button
            key={c}
            size="icon-sm"
            onClick={() => onChange(c)}
            style={{ backgroundColor: c }}
            className={cn(
              value === c
                ? "ring-1 ring-primary ring-offset-1 ring-offset-background scale-110"
                : "hover:scale-110 opacity-70 hover:opacity-100"
            )}
          />
        ))}
      </div>
    </div>
  )
}