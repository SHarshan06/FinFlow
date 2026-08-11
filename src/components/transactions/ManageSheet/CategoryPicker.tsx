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

// ─── Icon helper ──────────────────────────────────────────────────────────────

function CategoryIcon({ icon, size = "md" }: {
  icon?: string | null
  size?: "sm" | "md"
}) {
  const Icon = icon ? (LucideIcons as any)[icon] as React.ElementType : null
  return (
    <span className="flex items-center justify-center shrink-0 text-muted-foreground">
      {Icon && <Icon className={size === "sm" ? "w-2.5 h-2.5" : "w-3 h-3"} />}
    </span>
  )
}

// ─── CategoryPicker ───────────────────────────────────────────────────────────
// Single combobox. Parent categories act as non-selectable group headers.
// Only subcategories (or standalone parents with no children) are selectable.
// Selected item shows as "Parent › Child" in the trigger.

interface CategoryPickerProps {
  categories: Category[]
  value: string
  onChange: (id: string) => void
  filterType?: TransactionType | ""
  error?: string
}

export function CategoryPicker({ categories, value, onChange, filterType, error }: CategoryPickerProps) {
  const [open, setOpen] = React.useState(false)

  const matchesFilter = (c: Category) =>
    !filterType || c.type === "BOTH" || c.type === filterType

  // Build a map of parent → children
  const parents = categories.filter(c => c.parentId === null && matchesFilter(c))
  const childrenOf = (parentId: string) =>
    categories.filter(c => c.parentId === parentId && matchesFilter(c))

  // Resolve the currently selected category + its parent (for display)
  const selectedCat    = categories.find(c => c.id === value)
  const selectedParent = selectedCat?.parentId
    ? categories.find(c => c.id === selectedCat.parentId)
    : null

  const triggerLabel = selectedCat
    ? selectedParent
      ? `${selectedParent.name} › ${selectedCat.name}`
      : selectedCat.name
    : null

  function handleSelect(id: string) {
    onChange(id)
    setOpen(false)
  }

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange("")
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Popover open={open} onOpenChange={setOpen} modal>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={!!error}
            className={cn(
              "w-full justify-between h-auto py-0 px-0 font-normal overflow-hidden bg-transparent",
              !selectedCat && "text-muted-foreground"
            )}
          >
            {/* Icon prefix */}
            <span className="flex items-center justify-center w-8 h-8 border-r border-input shrink-0">
              {selectedCat ? (
                <CategoryIcon icon={selectedCat.icon} size="md" />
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
              !selectedCat && "text-muted-foreground"
            )}>
              {triggerLabel ?? "Select category"}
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
            <CommandInput placeholder="Search categories…" className="h-8" />
            <CommandList>
              <CommandEmpty>
                <span className="text-xs text-muted-foreground">No results found.</span>
              </CommandEmpty>

              {parents.map(parent => {
                const subs = childrenOf(parent.id)

                // Parent has subcategories — render as a non-selectable header
                // with its children as the selectable items underneath.
                if (subs.length > 0) {
                  return (
                    <CommandGroup
                      key={parent.id}
                      heading={
                        <span className="flex items-center gap-1.5 text-xs font-medium">
                          <CategoryIcon icon={parent.icon} size="sm" />
                          {parent.name}
                        </span>
                      }
                    >
                      {subs.map(sub => (
                        <CommandItem
                          key={sub.id}
                          value={`${parent.name} ${sub.name}`}
                          onSelect={() => handleSelect(sub.id)}
                          data-checked={value === sub.id}
                          className="flex items-center gap-2 py-2 pl-5"
                        >
                          <CategoryIcon icon={sub.icon} size="md" />
                          <span className="flex-1 text-sm">{sub.name}</span>
                          {value === sub.id && (
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                          )}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )
                }

                // Standalone parent (no children) — selectable as-is.
                return (
                  <CommandGroup key={parent.id}>
                    <CommandItem
                      value={parent.name}
                      onSelect={() => handleSelect(parent.id)}
                      data-checked={value === parent.id}
                      className="flex items-center gap-2 py-2"
                    >
                      <CategoryIcon icon={parent.icon} size="md" />
                      <span className="flex-1 text-sm">{parent.name}</span>
                      {value === parent.id && (
                        <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                      )}
                    </CommandItem>
                  </CommandGroup>
                )
              })}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </div>
  )
}