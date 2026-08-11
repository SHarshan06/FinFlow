// src/components/settings/categories/icon-color-pickers.tsx
"use client"

import { useState, useMemo, type ComponentType } from "react"
import * as LucideIcons from "lucide-react"
import { HelpCircle } from "lucide-react"
import type { LucideProps } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/src/components/ui/popover"
import { Input } from "@/src/components/ui/input"
import { Button } from "@/src/components/ui/button"
import { cn } from "@/src/lib/utils"

// ─── Icon registry ──────────────────────────────────────────────────────────
// Derived at runtime from whatever lucide-react actually ships, rather than
// a hand-maintained list, so new icon releases are picked up for free.

const EXCLUDED_EXPORTS = new Set(["createLucideIcon", "icons", "default"])

type IconComponent = ComponentType<LucideProps>

export const ICON_MAP: Record<string, IconComponent> = Object.fromEntries(
  Object.entries(LucideIcons).filter(
    ([name, value]) =>
      !EXCLUDED_EXPORTS.has(name) &&
      /^[A-Z]/.test(name) &&
      (typeof value === "function" || typeof value === "object")
  )
) as Record<string, IconComponent>

export const ICON_NAMES = Object.keys(ICON_MAP).sort()

export function CategoryIcon({
  name,
  className,
}: {
  name?: string | null
  className?: string
}) {
  const Icon = (name && ICON_MAP[name]) || HelpCircle
  return <Icon className={className} />
}

// ─── Icon picker ────────────────────────────────────────────────────────────

const POPULAR_ICONS = [
  "Wallet", "Home", "Car", "ShoppingCart", "ShoppingBag", "UtensilsCrossed",
  "Coffee", "Plane", "Heart", "HeartPulse", "Briefcase", "GraduationCap",
  "Gift", "PiggyBank", "CreditCard", "Receipt", "Dumbbell", "Gamepad2",
  "Music", "Film", "Train", "Fuel", "Phone", "Wifi", "Zap", "Droplets",
  "PawPrint", "Baby", "Shirt", "Laptop", "Smartphone", "Sparkles", "Tag",
]

const MAX_RESULTS = 72

export function IconPickerButton({
  value,
  onChange,
}: {
  value?: string | null
  onChange: (icon: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")

  const results = useMemo(() => {
    if (!query.trim()) return POPULAR_ICONS
    const q = query.trim().toLowerCase()
    return ICON_NAMES.filter((n) => n.toLowerCase().includes(q)).slice(0, MAX_RESULTS)
  }, [query])

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-8 shrink-0">
          <CategoryIcon name={value} className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72 p-2" align="start">
        <Input
          autoFocus
          placeholder="Search icons…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="h-8 text-[13px] mb-2"
        />
        <div className="grid grid-cols-8 gap-1 max-h-56 overflow-y-auto">
          {results.map((name) => (
            <button
              key={name}
              type="button"
              title={name}
              onClick={() => {
                onChange(name)
                setOpen(false)
                setQuery("")
              }}
              className={cn(
                "flex items-center justify-center size-7 rounded-md hover:bg-muted transition-colors",
                value === name && "bg-primary/10 text-primary"
              )}
            >
              <CategoryIcon name={name} className="size-4" />
            </button>
          ))}
          {results.length === 0 && (
            <p className="col-span-8 text-[12px] text-muted-foreground text-center py-4">
              No icons found
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ─── Color picker ───────────────────────────────────────────────────────────

const COLOR_SWATCHES = [
  "#22c55e", "#0ea5e9", "#6366f1", "#14b8a6", "#8b5cf6", "#ec4899",
  "#06b6d4", "#64748b", "#f97316", "#84cc16", "#a855f7", "#f59e0b",
  "#ef4444", "#e11d48", "#10b981", "#94a3b8",
]

export function ColorPickerButton({
  value,
  onChange,
}: {
  value?: string | null
  onChange: (color: string) => void
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="icon" className="size-8 shrink-0">
          <span
            className="size-4 rounded-full border border-border"
            style={{ backgroundColor: value || "#94a3b8" }}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-44 p-2" align="start">
        <div className="grid grid-cols-6 gap-1.5">
          {COLOR_SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => onChange(c)}
              className={cn(
                "size-6 rounded-full border-2 transition-transform",
                value === c ? "border-foreground scale-110" : "border-transparent"
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}