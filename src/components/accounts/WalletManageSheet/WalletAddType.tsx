"use client"

import { Check } from "lucide-react"
import { cn } from "@/src/lib/utils"
import { WalletIcon } from "../WalletSharedComponents/WalletIcon"
import { WALLET_TYPES } from "@/src/constants/wallets"
import type { WalletType } from "@/src/types/wallets"

interface WalletAddTypeProps {
  value: WalletType | ""
  onChange: (t: WalletType) => void
}

export function WalletAddType({ value, onChange }: WalletAddTypeProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-2">
        {WALLET_TYPES.map((wt) => {
          const selected = value === wt.type
          return (
            <button
              key={wt.type}
              onClick={() => onChange(wt.type)}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl border text-left transition-all duration-200",
                selected
                  ? "border-primary/40 bg-primary/5 shadow-sm"
                  : "border-border hover:border-border/80 hover:bg-muted/30"
              )}
              style={selected ? { borderColor: `${wt.color}60`, backgroundColor: `${wt.color}0d` } : {}}
            >
              <div className="flex items-center justify-center shrink-0">
                <WalletIcon type={wt.type} color={wt.color} size="xs" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{wt.label}</p>
                <p className="text-xs text-muted-foreground truncate">{wt.desc}</p>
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