"use client"

import * as React from "react"
import { ChevronsUpDown, Store, X } from "lucide-react"

import { Button } from "@/src/components/ui/button"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import {
  Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList,
} from "@/src/components/ui/command"
import { cn } from "@/src/lib/utils"

interface MerchantPickerProps {
  value: string
  onChange: (value: string) => void
  suggestions: string[]
  placeholder?: string
  disabled?: boolean
}

export function MerchantPicker({
  value,
  onChange,
  suggestions,
  placeholder = "Type or choose recent merchant…",
  disabled,
}: MerchantPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState(value)

  React.useEffect(() => {
    setInputValue(value)
  }, [value])

  const filtered = React.useMemo(() => {
    const q = inputValue.trim().toLowerCase()
    if (!q) return suggestions
    return suggestions.filter(s => s.toLowerCase().includes(q))
  }, [inputValue, suggestions])

  const showAddNew =
    inputValue.trim().length > 0 &&
    !suggestions.some(s => s.toLowerCase() === inputValue.trim().toLowerCase())

  function handleSelect(merchant: string) {
    setInputValue(merchant)
    onChange(merchant)
    setOpen(false)
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    setInputValue("")
    onChange("")
  }

  function handleOpenChange(next: boolean) {
    if (!next) onChange(inputValue.trim())
    setOpen(next)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          disabled={disabled}
          aria-expanded={open}
          className={cn(
            "w-full justify-between h-auto py-0 px-0 font-normal overflow-hidden bg-transparent hover:bg-transparent",
            !inputValue && "text-muted-foreground"
          )}
        >
          {/* Icon prefix — same pattern as TransactionWalletPicker */}
          <span className="flex items-center justify-center w-8 h-8 border-r border-input shrink-0 text-muted-foreground">
            <Store className="w-3.5 h-3.5" />
          </span>

          <span className={cn(
            "flex-1 text-left text-sm px-1 truncate",
            !inputValue && "text-muted-foreground"
          )}>
            {inputValue || placeholder}
          </span>

          <span className="flex items-center gap-1 px-2 shrink-0">
            {inputValue && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={e => e.key === "Enter" && (e.stopPropagation(), onChange(""), setInputValue(""))}
                className="rounded p-0.5 hover:bg-muted"
                aria-label="Clear merchant"
              >
                <X className="w-3 h-3 text-muted-foreground" />
              </span>
            )}
            <ChevronsUpDown className="h-3.5 w-3.5 text-muted-foreground" />
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        style={{ maxHeight: "280px", overflow: "hidden" }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search or type new merchant…"
            className="h-9"
            value={inputValue}
            onValueChange={v => {
              setInputValue(v)
              if (!open) setOpen(true)
            }}
          />
          <CommandList>
            {showAddNew && (
              <CommandGroup heading="New">
                <CommandItem
                  value={`__new__${inputValue}`}
                  onSelect={() => handleSelect(inputValue.trim())}
                  className="flex items-center gap-2 py-2 text-sm"
                >
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary shrink-0 text-[10px] font-bold">
                    +
                  </span>
                  Add <span className="font-medium ml-1">"{inputValue.trim()}"</span>
                </CommandItem>
              </CommandGroup>
            )}

            {filtered.length > 0 ? (
              <CommandGroup heading={inputValue.trim() ? "Matches" : "Recent"}>
                {filtered.map(merchant => (
                  <CommandItem
                    key={merchant}
                    value={merchant}
                    onSelect={() => handleSelect(merchant)}
                    data-checked={value === merchant}
                    className="flex items-center gap-2 py-2"
                  >
                    <Store className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-sm">{merchant}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : !showAddNew ? (
              <CommandEmpty>
                <span className="text-xs text-muted-foreground">
                  No recent merchants. Type to add a new one.
                </span>
              </CommandEmpty>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}