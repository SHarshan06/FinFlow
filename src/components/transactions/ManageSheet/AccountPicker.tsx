"use client"

import * as React from "react"
import { ChevronsUpDown, Wallet, X } from "lucide-react"

import { Button } from "@/src/components/ui/button"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import {
  Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList,
} from "@/src/components/ui/command"
import { cn } from "@/src/lib/utils"
import { SerializedAccount } from "@/src/types/accounts"
import { formatCurrency } from "@/src/constants/accounts"

export function TransactionAccountPicker({
  accounts,
  value,
  onChange,
  exclude,
  placeholder = "Select account",
  error,
}: {
  accounts: SerializedAccount[]
  value: string
  onChange: (id: string) => void
  exclude?: string
  placeholder?: string
  error?: string
}) {
  const [open, setOpen] = React.useState(false)
  const filtered = accounts.filter(a => a.id !== exclude)
  const selected = filtered.find(a => a.id === value)

  function handleSelect(accountId: string) {
    onChange(accountId)
    setOpen(false)
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange("")
  }

  function handleOpenChange(next: boolean) {
    if (!next && !selected) onChange("")
    setOpen(next)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange} modal>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-invalid={!!error}
          aria-expanded={open}
          className={cn(
            "w-full justify-between h-auto py-0 px-0 font-normal overflow-hidden",
            !selected && "text-muted-foreground"
          )}
        >
          {/* Icon prefix */}
          <span className="flex items-center justify-center w-8 h-8 border-r border-input shrink-0 text-muted-foreground">
            <Wallet className="w-3.5 h-3.5" />
          </span>

          <span className={cn(
            "flex-1 text-left text-sm px-1 truncate",
            !selected && "text-muted-foreground"
          )}>
            {selected ? (
              <div className="flex items-center gap-2">
                <span>{selected.name}</span>
                <span className="text-xs text-muted-foreground font-mono">
                  {formatCurrency(selected.balance)}
                </span>
              </div>
            ) : (
              placeholder
            )}
          </span>

          <span className="flex items-center gap-1 px-2 shrink-0">
            {value && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={e => e.key === "Enter" && (e.stopPropagation(), onChange(""))}
                className="rounded p-0.5 hover:bg-muted"
                aria-label="Clear account"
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
            placeholder="Search accounts…"
            className="h-9"
          />
          <CommandList>
            {filtered.length > 0 ? (
              <CommandGroup>
                {filtered.map(account => (
                  <CommandItem
                    key={account.id}
                    value={account.id}
                    onSelect={() => handleSelect(account.id)}
                    data-checked={value === account.id}
                    className="flex items-center gap-2 py-2"
                  >
                    <Wallet className="w-3.5 h-3.5 shrink-0 text-muted-foreground" />
                    <span className="flex-1 text-sm font-medium">{account.name}</span>
                    <span className="text-xs text-muted-foreground font-mono">
                      {formatCurrency(account.balance)}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : (
              <CommandEmpty>
                <span className="text-xs text-muted-foreground">
                  No accounts found.
                </span>
              </CommandEmpty>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}