"use client"

import * as React from "react"
import * as LucideIcons from "lucide-react"
import { ChevronsUpDown, X } from "lucide-react"

import { Button } from "@/src/components/ui/button"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import {
  Command, CommandEmpty, CommandGroup, CommandInput,
  CommandItem, CommandList,
} from "@/src/components/ui/command"
import { cn } from "@/src/lib/utils"
import { Category } from "@/src/types/categories"
import type { TransactionType } from "@/src/types/transactions"

// ─── Icon helper ─────────────────────────────────────────────────────────────

function CategoryIcon({ icon, size = "md" }: {
  icon?: string | null
  size?: "sm" | "md"
}) {
  const Icon = icon ? (LucideIcons as any)[icon] as React.ElementType : null
  return (
    <span className="flex items-center justify-center shrink-0">
      {Icon && <Icon className={size === "sm" ? "w-2.5 h-2.5" : "w-3 h-3"} />}
    </span>
  )
}

// ─── Combobox ─────────────────────────────────────────────────────────────────

interface ComboboxProps {
  items: Category[]
  value: string
  onChange: (id: string) => void
  placeholder: string
  error?: string
  indented?: boolean
}

function CategoryCombobox({ items, value, onChange, placeholder, error, indented }: ComboboxProps) {
  const [open, setOpen] = React.useState(false)
  const selected = items.find(c => c.id === value)

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange("")
  }

  function handleOpenChange(next: boolean) {
    if (!next && !selected) onChange("")
    setOpen(next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Popover open={open} onOpenChange={handleOpenChange} modal={true}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={!!error}
            className={cn(
              "w-full justify-between h-auto py-0 px-0 font-normal overflow-hidden",
              !selected && "text-muted-foreground"
            )}
          >
            {/* Icon prefix */}
            <span className="flex items-center justify-center w-8 h-8 border-r border-input shrink-0">
              {selected ? (
                <CategoryIcon icon={selected.icon} size="md" />
              ) : (
                <span className="text-muted-foreground">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.5a2 2 0 00-1 .267M7 21H5a2 2 0 01-2-2v-4m0 0H3a2 2 0 00-2 2v4a2 2 0 002 2h4" />
                  </svg>
                </span>
              )}
            </span>

            <span className={cn(
              "flex-1 text-left text-sm px-1 truncate",
              !selected && "text-muted-foreground"
            )}>
              {selected ? (
                <span className="font-medium">{selected.name}</span>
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
                  aria-label="Clear category"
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
          style={{ maxHeight: "300px", overflow: "hidden" }}
        >
          <Command>
            <CommandInput placeholder="Search categories…" className="h-9" />
            <CommandList>
              {items.length > 0 ? (
                <CommandGroup>
                  {items.map(item => (
                    <CommandItem
                      key={item.id}
                      value={item.id}
                      onSelect={() => {
                        onChange(item.id)
                        setOpen(false)
                      }}
                      data-checked={value === item.id}
                      className={cn("flex items-center gap-2 py-2", indented && "pl-2")}
                    >
                      <CategoryIcon icon={item.icon} size={indented ? "sm" : "md"} />
                      <span className={cn("flex-1 text-sm", indented && "text-muted-foreground")}>
                        {item.name}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ) : (
                <CommandEmpty>
                  <span className="text-xs text-muted-foreground">No results found.</span>
                </CommandEmpty>
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}

// ─── CategoryPicker ───────────────────────────────────────────────────────────

interface CategoryPickerProps {
  categories: Category[]
  value: string
  onChange: (id: string) => void
  filterType?: TransactionType | ""
  error?: string
}

export function CategoryPicker({ categories, value, onChange, filterType, error }: CategoryPickerProps) {
  const matchesFilter = (c: Category) =>
    !filterType || c.type === "BOTH" || c.type === filterType

  const parents = categories.filter(c => c.parentId === null && matchesFilter(c))
  const allSubs = categories.filter(c => c.parentId !== null)

  const selectedCat = categories.find(c => c.id === value)
  const isSubSelected = selectedCat?.parentId != null
  const activeParentId = isSubSelected ? selectedCat!.parentId! : value

  const subs = allSubs.filter(c => c.parentId === activeParentId && matchesFilter(c))
  const hasSubs = subs.length > 0

  return (
    <div className="flex flex-col gap-2">
      <CategoryCombobox
        items={parents}
        value={activeParentId}
        onChange={id => onChange(id)}
        placeholder="Select category"
        error={hasSubs && !isSubSelected ? undefined : error}
      />

      {hasSubs && (
        <CategoryCombobox
          items={subs}
          value={isSubSelected ? value : ""}
          onChange={id => onChange(id === "" ? activeParentId : id)}
          placeholder="Select subcategory (optional)"
          indented
          error={isSubSelected ? error : undefined}
        />
      )}
    </div>
  )
}