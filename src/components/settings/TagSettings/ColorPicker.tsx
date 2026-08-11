"use client"

import { useState } from "react"
import { X } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/src/components/ui/popover"
import { Button } from "../../ui/button"
import { COLORS } from "@/src/constants/accounts"

type ColorPickerProps = {
  value: string
  onChange: (color: string) => void
  side?: "top" | "right" | "bottom" | "left"
}

const DEFAULT_COLOR = COLORS[0]

export function ColorPicker({ value, onChange, side = "bottom" }: ColorPickerProps) {
  const [open, setOpen] = useState(false)
  const displayColor = value || DEFAULT_COLOR

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          type="button"
          size="icon-sm"
          title="Pick color"
          className="rounded-lg size-8"
        >
          <div
            className="h-5 w-5 rounded-full border border-border"
            style={{ backgroundColor: displayColor }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent side={side} className="w-56 p-3">
        <div className="flex flex-col gap-3">
          {/* Preset colors */}
          <div className="grid grid-cols-6 gap-2">
            {COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  onChange(color)
                  setOpen(false)
                }}
                className="h-6 w-6 rounded-full border-2 hover:scale-110 transition-transform"
                style={{
                  backgroundColor: color,
                  borderColor: displayColor === color ? "currentColor" : "transparent",
                }}
                title={color}
              />
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}