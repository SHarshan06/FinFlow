"use client"

import * as React from "react"
import { AlertCircle } from "lucide-react"

/** Inline validation hint */
export function FieldError({ msg }: { msg: string | undefined }) {
  if (!msg) return null
  return (
    <p className="flex items-center gap-1 text-[11px] text-destructive">
      <AlertCircle className="w-3 h-3 shrink-0" />
      {msg}
    </p>
  )
}

/** Section label */
export function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
      {children}
    </p>
  )
}