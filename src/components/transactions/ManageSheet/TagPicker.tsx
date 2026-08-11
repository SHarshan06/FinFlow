"use client"

import * as React from "react"
import { Tag, X, Check } from "lucide-react"
import type { Tag as TagType } from "../../../../generated/prisma/client"
import { cn } from "@/src/lib/utils"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import { Button } from "@/src/components/ui/button"
import {
  Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList,
} from "@/src/components/ui/command"

interface TagPickerProps {
  tags:     TagType[]
  value:    string[]
  onChange: (ids: string[]) => void
  placeholder?: string
  disabled?: boolean
}

export function TagPicker({ 
  tags, 
  value, 
  onChange,
  placeholder = "Add tags…",
  disabled,
}: TagPickerProps) {
  const [open, setOpen] = React.useState(false)
  const [inputValue, setInputValue] = React.useState("")

  function toggle(id: string) {
    onChange(value.includes(id) ? value.filter(v => v !== id) : [...value, id])
  }

  const selected = tags.filter(t => value.includes(t.id))

  function handleClear(e: React.MouseEvent) {
    e.stopPropagation()
    onChange([])
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          aria-expanded={open}
          className={cn(
            "w-full justify-between h-auto py-0 px-0 font-normal overflow-hidden bg-transparent hover:bg-transparent",
            selected.length === 0 && "text-muted-foreground"
          )}
        >
          {/* Icon prefix */}
          <span className="flex items-center justify-center w-8 h-8 border-r border-input shrink-0 text-muted-foreground">
            <Tag className="w-3.5 h-3.5" />
          </span>

          {/* Content */}
          <span className="flex-1 text-left text-sm px-1 min-w-0">
            {selected.length === 0 ? (
              <span className="text-muted-foreground">{placeholder}</span>
            ) : (
              <div className="flex flex-wrap gap-1 py-1">
                {selected.map(t => {
                  const bgColor = t.color ?? "#6366f1"
                  return (
                    <span
                      key={t.id}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap"
                      style={{
                        backgroundColor: bgColor + "20",
                        color: bgColor,
                        border: `1px solid ${bgColor}40`,
                      }}
                    >
                      {t.name}
                    </span>
                  )
                })}
              </div>
            )}
          </span>

          {/* Clear + chevron */}
          <span className="flex items-center gap-1 px-2 shrink-0">
            {selected.length > 0 && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={e => e.key === "Enter" && (e.stopPropagation(), onChange([]))}
                className="rounded p-0.5 hover:bg-muted"
                aria-label="Clear tags"
              >
                <X className="w-3 h-3 text-muted-foreground" />
              </span>
            )}
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[var(--radix-popover-trigger-width)] p-0"
        align="start"
        style={{ maxHeight: "320px", overflow: "hidden" }}
      >
        <Command shouldFilter={false}>
          <CommandInput
            placeholder="Search tags…"
            className="h-9"
            value={inputValue}
            onValueChange={setInputValue}
          />
          <CommandList>
            {tags.length === 0 ? (
              <CommandEmpty>
                <span className="text-xs text-muted-foreground">No tags yet</span>
              </CommandEmpty>
            ) : (
              <CommandGroup>
                {tags
                  .filter(t =>
                    inputValue.trim() === "" ||
                    t.name.toLowerCase().includes(inputValue.toLowerCase())
                  )
                  .map(t => {
                    const bgColor = t.color ?? "#6366f1"
                    const isSelected = value.includes(t.id)
                    return (
                      <CommandItem
                        key={t.id}
                        value={t.name}
                        onSelect={() => toggle(t.id)}
                        className="flex items-center gap-2 py-1.5 px-2 cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: bgColor }}
                        />
                        <span className="flex-1 text-sm">{t.name}</span>
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                        )}
                      </CommandItem>
                    )
                  })}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}