"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon, RefreshCw, Repeat2 } from "lucide-react"

import { Label } from "@/src/components/ui/label"
import { Input } from "@/src/components/ui/input"
import { Switch } from "@/src/components/ui/switch"
import { Separator } from "@/src/components/ui/separator"
import { Button } from "@/src/components/ui/button"
import { Calendar } from "@/src/components/ui/calendar"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/src/components/ui/select"
import { cn } from "@/src/lib/utils"
import { FieldError } from "./TransactionFormRenderers"

// Use the canonical types — do not redeclare locally
import type { RecurringUIData, RecurringFrequency } from "@/src/types/recurring"
export { type RecurringUIData } from "@/src/types/recurring"
export { RECURRING_UI_DEFAULT } from "@/src/types/recurring"

// ─── Constants ────────────────────────────────────────────────────────────────

const FREQUENCY_OPTIONS: { value: RecurringFrequency; label: string }[] = [
  { value: "DAILY",     label: "Daily" },
  { value: "WEEKLY",    label: "Weekly" },
  { value: "BIWEEKLY",  label: "Bi-weekly" },
  { value: "MONTHLY",   label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "YEARLY",    label: "Yearly" },
  { value: "CUSTOM",    label: "Every N days" },
]

// ─── Component ────────────────────────────────────────────────────────────────

interface RecurringSectionProps {
  data:   RecurringUIData
  set:    (patch: Partial<RecurringUIData>) => void
  errors: Partial<Record<keyof RecurringUIData, string>>
}

export function RecurringSection({ data, set, errors }: RecurringSectionProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 flex flex-col gap-3">
      {/* Toggle row */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Repeat2 className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-medium">Recurring transaction</span>
        </div>
        <Switch
          checked={data.enabled}
          onCheckedChange={v => set({ enabled: v })}
        />
      </div>

      {data.enabled && (
        <>
          <Separator />

          {/* Frequency */}
          <div className="flex flex-col gap-1.5">
            <Label className="text-xs font-medium">Frequency</Label>
            <Select
              value={data.frequency}
              onValueChange={v => set({ frequency: v as RecurringFrequency })}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FREQUENCY_OPTIONS.map(opt => (
                  <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Custom days */}
          {data.frequency === "CUSTOM" && (
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">Every how many days?</Label>
              <div className="relative">
                <Input
                  type="number"
                  min="1"
                  placeholder="e.g. 14"
                  value={data.customDays}
                  onChange={e => set({ customDays: e.target.value })}
                  className={cn(errors.customDays && "border-destructive")}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                  days
                </span>
              </div>
              <FieldError msg={errors.customDays} />
            </div>
          )}

          {/* End condition */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">
                End date <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal text-sm",
                      !data.endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3.5 w-3.5 shrink-0" />
                    {data.endDate
                      ? format(new Date(data.endDate + "T00:00:00"), "MMM d, yyyy")
                      : "No end"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={data.endDate ? new Date(data.endDate + "T00:00:00") : undefined}
                    onSelect={d => set({ endDate: d ? format(d, "yyyy-MM-dd") : "" })}
                    initialFocus
                    disabled={date => date < new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label className="text-xs font-medium">
                Max times <span className="text-muted-foreground font-normal">(optional)</span>
              </Label>
              <Input
                type="number"
                min="1"
                placeholder="Unlimited"
                value={data.maxOccurrences}
                onChange={e => set({ maxOccurrences: e.target.value })}
              />
            </div>
          </div>

          {/* Preview pill */}
          <div className="flex items-center gap-2 mt-1 p-2.5 rounded-lg bg-background border border-border">
            <RefreshCw className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="text-xs text-muted-foreground">
              Repeats{" "}
              <span className="font-medium text-foreground">
                {data.frequency === "CUSTOM"
                  ? `every ${data.customDays || "?"} days`
                  : FREQUENCY_OPTIONS.find(f => f.value === data.frequency)?.label.toLowerCase()}
              </span>
              {data.endDate && (
                <> until <span className="font-medium text-foreground">
                  {format(new Date(data.endDate + "T00:00:00"), "MMM d, yyyy")}
                </span></>
              )}
              {data.maxOccurrences && (
                <>, max <span className="font-medium text-foreground">{data.maxOccurrences}×</span></>
              )}
            </span>
          </div>
        </>
      )}
    </div>
  )
}