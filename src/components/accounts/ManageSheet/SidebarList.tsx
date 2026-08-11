"use client"

import * as React from "react"
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { restrictToVerticalAxis, restrictToParentElement } from "@dnd-kit/modifiers"
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { ChevronRight, GripVertical, Plus } from "lucide-react"
import { cn } from "@/src/lib/utils"
import { ACCOUNT_TYPE_LABELS } from "@/src/constants/accounts"
import type { SerializedAccount, AccountType } from "@/src/types/accounts"
import { AccountIcon } from "../SharedComponents/AccountIcon"
import { Button } from "../../ui/button"

type AccountFilter = "all" | "active" | "archived"

interface AccountSidebarListProps {
  accounts:   SerializedAccount[]
  selectedId: string | null
  onSelect:     (account: SerializedAccount) => void
  onAddAccount: () => void
  onReorder:    (accountId: string, newOrderedIds: string[]) => void
}

const FILTERS: { value: AccountFilter; label: string }[] = [
  { value: "all",      label: "All"      },
  { value: "active",   label: "Active"   },
  { value: "archived", label: "Archived" },
]

const ACCOUNT_GROUPS: { label: string; types: AccountType[] }[] = [
  { label: "Cash & Equivalents", types: ["CASH", "BANK", "E_WALLET", "SAVINGS"] },
  { label: "Debit Cards",        types: ["DEBIT_CARD"]                           },
  { label: "Credit Cards",       types: ["CREDIT_CARD"]                          },
  { label: "Investments",        types: ["INVESTMENT"]                           },
  { label: "Loans",              types: ["LOAN"]                                 },
  { label: "Other",              types: ["OTHER"]                                },
]

function SortableAccountRow({
  account, active, onSelect,
}: {
  account:  SerializedAccount
  active:   boolean
  onSelect: (account: SerializedAccount) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: account.id })

  const color = account.color ?? "#6b7280"

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={() => onSelect(account)}
      className={cn(
        "group relative flex items-center gap-2 py-2 pl-0.5 pr-2 mb-1 cursor-pointer transition-colors rounded-lg bg-muted/20",
        active ? "bg-primary/8 border-l-2 border-primary" : "hover:bg-muted/60",
        account.isArchived && "opacity-60",
        isDragging && "z-10 opacity-80 shadow-sm"
      )}
    >
      <div className="flex items-center gap-0 shrink-0">
        <button
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="cursor-grab text-muted-foreground/40 group-hover:text-muted-foreground shrink-0"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </button>
        <AccountIcon type={account.type} color={color} size="xs" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold truncate leading-tight mb-0.5">{account.name}</p>
        <p className="text-[10px] text-muted-foreground leading-tight">
          {ACCOUNT_TYPE_LABELS[account.type]}
        </p>
      </div>

      <ChevronRight className="w-3 h-3 text-muted-foreground/40 shrink-0" />
    </div>
  )
}

function AccountGroup({
  label, accounts, selectedId, onSelect, onReorder,
}: {
  label:      string
  accounts:   SerializedAccount[]
  selectedId: string | null
  onSelect:   (account: SerializedAccount) => void
  onReorder:  (accountId: string, newOrderedIds: string[]) => void
}) {
  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )

  const ids = accounts.map((a) => a.id)

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = ids.indexOf(active.id as string)
    const newIndex = ids.indexOf(over.id as string)
    const newOrder = arrayMove(ids, oldIndex, newIndex)
    onReorder(active.id as string, newOrder)
  }

  return (
    <div className="mb-4">
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground/70 mb-1">
        {label}
      </p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {accounts.map((account) => (
            <SortableAccountRow
              key={account.id}
              account={account}
              active={selectedId === account.id}
              onSelect={onSelect}
            />
          ))}
        </SortableContext>
      </DndContext>
    </div>
  )
}

export function AccountSidebarList({
  accounts, selectedId,
  onSelect, onAddAccount, onReorder,
}: AccountSidebarListProps) {
  const [filter, setFilter] = React.useState<AccountFilter>("all")

  const filteredAccounts = accounts.filter((a) => {
    if (filter === "active")   return !a.isArchived
    if (filter === "archived") return  a.isArchived
    return true
  })

  const groupedAccounts = ACCOUNT_GROUPS
    .map((group) => ({
      label:    group.label,
      accounts: filteredAccounts.filter((a) => group.types.includes(a.type)),
    }))
    .filter((group) => group.accounts.length > 0)

  return (
    <div className="w-70 shrink-0 border-r bg-muted/20 flex flex-col overflow-hidden p-4">
      <div className="flex justify-between items-center pb-4">
        <div>
          <p className="text-sm font-semibold">My Accounts</p>
          <p className="text-xs text-muted-foreground mt-0.5">Drag to reorder within a group.</p>
        </div>
        <Button onClick={onAddAccount} size="icon-lg" className="rounded-md">
          <Plus />
        </Button>
      </div>

      <div className="flex items-center gap-0.5 rounded-lg bg-muted p-1 h-8 mb-3">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={cn(
              "flex-1 px-2.5 py-1 rounded-sm text-xs font-medium transition-colors",
              filter === f.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        {groupedAccounts.length === 0 && (
          <p className="text-xs text-muted-foreground text-center mt-6">
            No {filter === "all" ? "" : filter} accounts.
          </p>
        )}
        {groupedAccounts.map((group) => (
          <AccountGroup
            key={group.label}
            label={group.label}
            accounts={group.accounts}
            selectedId={selectedId}
            onSelect={onSelect}
            onReorder={onReorder}
          />
        ))}
      </div>

      <Button onClick={onAddAccount} size="lg" className="rounded-md">
        <Plus />
        Add Account
      </Button>
    </div>
  )
}