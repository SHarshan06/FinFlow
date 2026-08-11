import { cn } from "@/src/lib/utils"
import { COLORS } from "@/src/constants/accounts"
import { Label } from "../../ui/label"
import { Button } from "../../ui/button"

interface AccountColorPickerProps {
  value: string
  onChange: (color: string) => void
}

export function AccountColorPicker({ value, onChange }: AccountColorPickerProps) {
  return (
    <div className="flex flex-col gap-2">
      <Label className="text-xs">Color</Label>

      <div className="grid grid-cols-10 gap-2">
        {COLORS.map((c) => (
          <Button
            key={c}
            type="button"
            size="icon-sm"
            onClick={() => onChange(c)}
            style={{ backgroundColor: c }}
            className={cn(
              "rounded-full transition-transform",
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