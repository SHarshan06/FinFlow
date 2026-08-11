"use client"

import { Check } from "lucide-react"
import { cn } from "@/src/lib/utils"
import { AccountIcon } from "../SharedComponents/AccountIcon"
import { ACCOUNT_TYPES } from "@/src/constants/accounts"
import type { AccountType } from "@/src/types/accounts"

interface AccountAddTypeProps {
  value: AccountType | ""
  onChange: (t: AccountType) => void
}

export function AccountAddType({ value, onChange }: AccountAddTypeProps) {
  return (
    <div className="flex flex-col">
      <div className="grid grid-cols-1 gap-2">
        {ACCOUNT_TYPES.map((at) => {
          const selected = value === at.type
          return (
            <button
              key={at.type}
              onClick={() => onChange(at.type)}
              className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-lg border text-left transition-all duration-200",
                selected
                  ? "border-primary/40 bg-primary/5 shadow-sm"
                  : "border-border hover:border-border/80 hover:bg-muted/30"
              )}
              style={selected ? { borderColor: `${at.color}60`, backgroundColor: `${at.color}0d` } : {}}
            >
              <div className="flex items-center justify-center shrink-0">
                <AccountIcon type={at.type} color={at.color} size="xs" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{at.label}</p>
                <p className="text-xs text-muted-foreground truncate">{at.desc}</p>
              </div>
              {selected && (
                <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0">
                  <Check className="w-3 h-3 text-primary-foreground" />
                </div>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}