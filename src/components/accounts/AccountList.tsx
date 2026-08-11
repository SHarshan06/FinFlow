"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, GripVertical } from "lucide-react"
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

import { AccountIcon } from "@/src/components/accounts/SharedComponents/AccountIcon"
import { ACCOUNT_TYPE_LABELS, formatCurrency } from "@/src/constants/accounts"
import type { SerializedAccount } from "@/src/types/accounts"
import { cn } from "@/src/lib/utils"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/src/components/ui/collapsible"
import { Separator } from "@/src/components/ui/separator"
import { Badge } from "@/src/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/src/components/ui/tooltip"
import { useAccountReorder } from "@/src/hooks/use-account-reorder"

function getAccountValue(account: SerializedAccount): number {
  return Number(account.balance)
}

function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date
  const now = new Date()
  const seconds = Math.floor((now.getTime() - d.getTime()) / 1000)

  if (seconds < 60) return "just now"
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`

  return d.toLocaleDateString("en-GB") // pin locale so server & client agree
}

const ARCHIVED_GROUP = "Archived"

const GROUP_ORDER = [
  "Cash & Equivalents",
  "Debit Cards",
  "Investments",
  "Other",
  "Credit Cards",
  "Loans",
]

const TYPE_TO_GROUP: Record<SerializedAccount["type"], string> = {
  BANK:        "Cash & Equivalents",
  CASH:        "Cash & Equivalents",
  E_WALLET:    "Cash & Equivalents",
  SAVINGS:     "Cash & Equivalents",
  CREDIT_CARD: "Credit Cards",
  DEBIT_CARD:  "Debit Cards",
  INVESTMENT:  "Investments",
  LOAN:        "Loans",
  OTHER:       "Other",
}

function buildGroups(accounts: SerializedAccount[]) {
  const map = new Map<string, { total: number; accounts: SerializedAccount[] }>()
  for (const label of GROUP_ORDER) map.set(label, { total: 0, accounts: [] })
  map.set(ARCHIVED_GROUP, { total: 0, accounts: [] })

  for (const account of accounts) {
    // Archived accounts get their own group instead of being dropped —
    // otherwise there's no way to navigate to them at all.
    const label = account.isArchived ? ARCHIVED_GROUP : (TYPE_TO_GROUP[account.type] ?? "Other")
    const g = map.get(label)!
    g.total += getAccountValue(account)
    g.accounts.push(account)
  }
  for (const [label, g] of map) {
    if (g.accounts.length === 0) map.delete(label)
  }
  return map
}

function cap(raw: string): string {
  return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase().replace(/_/g, " ")
}

function getSubtitle(account: SerializedAccount): string {
  const base = ACCOUNT_TYPE_LABELS[account.type] ?? cap(account.type)

  switch (account.type) {
    case "BANK":
    case "SAVINGS":
      return account.accountType ? `${base} · ${cap(account.accountType)}` : base
    case "CREDIT_CARD":
    case "DEBIT_CARD":
      return account.cardNetwork ? `${base} · ${cap(account.cardNetwork)}` : base
    default:
      return base
  }
}

interface AccountGroupedListProps {
  accounts:   SerializedAccount[]
  onSelect?:  (account: SerializedAccount) => void
  onReorder?: (reordered: SerializedAccount[]) => void
}

function SortableAccountRow({
  account, isLast, onSelect, draggable = true,
}: {
  account: SerializedAccount
  isLast: boolean
  onSelect?: (account: SerializedAccount) => void
  draggable?: boolean
}) {
  const router = useRouter()
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: account.id, disabled: !draggable })

  const displayValue = getAccountValue(account)

  function handleClick() {
    onSelect?.(account)
    router.push(`/accounts/${account.id}`)
  }

  return (
    <React.Fragment>
      <div
        ref={setNodeRef}
        style={{
          transform: CSS.Transform.toString(transform),
          transition,
        }}
        className={cn(
          "group flex items-center pr-3 py-2 transition-colors",
          "hover:bg-muted/40",
          isDragging && "z-10 bg-muted/40 opacity-80 shadow-sm"
        )}
      >
        {draggable ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                {...attributes}
                {...listeners}
                onClick={(e) => e.stopPropagation()}
                className={cn(
                  "rounded-sm cursor-grab active:cursor-grabbing transition-opacity shrink-0",
                  "opacity-0 group-hover:opacity-100"
                )}
              >
                <GripVertical className="w-3.5 h-3.5 text-muted-foreground/60" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="left" className="text-xs">Drag to reorder</TooltipContent>
          </Tooltip>
        ) : (
          <div className="w-3.5 shrink-0" />
        )}

        <button
          onClick={handleClick}
          className="flex items-center gap-2 flex-1 min-w-0 text-left cursor-pointer"
        >
          <AccountIcon
            type={account.type}
            color={account.color ?? "#6366f1"}
            size="xs"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-sm font-medium text-foreground truncate leading-snug">
                {account.name}
              </p>
              {account.isArchived && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 shrink-0 font-normal">
                  Archived
                </Badge>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground leading-snug truncate">
              {getSubtitle(account)}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className={cn(
              "text-md font-semibold font-mono leading-snug",
              displayValue < 0 ? "text-destructive" : "text-foreground"
            )}>
              {formatCurrency(displayValue)}
            </p>
            <p className="text-[10px] text-muted-foreground/70">
              synced {formatRelativeTime(account.updatedAt)}
            </p>
          </div>
        </button>
      </div>

      {!isLast && <Separator className="opacity-30" />}
    </React.Fragment>
  )
}

function AccountGroupSection({
  label, total, isOpen, onToggle, groupAccounts, onReorder, onSelect,
}: {
  label: string
  total: number
  isOpen: boolean
  onToggle: () => void
  groupAccounts: SerializedAccount[]
  onReorder: (accountId: string, newOrderedIds: string[]) => void
  onSelect?: (account: SerializedAccount) => void
}) {
  const isArchivedGroup = label === ARCHIVED_GROUP

  const sensors = useSensors(
    useSensor(MouseSensor, {}),
    useSensor(TouchSensor, {}),
    useSensor(KeyboardSensor, {})
  )

  const ids = groupAccounts.map((a) => a.id)

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return

    const oldIndex = ids.indexOf(active.id as string)
    const newIndex = ids.indexOf(over.id as string)
    const newOrder = arrayMove(ids, oldIndex, newIndex)

    onReorder(active.id as string, newOrder)
  }

  const rows = groupAccounts.map((account, i) => (
    <SortableAccountRow
      key={account.id}
      account={account}
      isLast={i === groupAccounts.length - 1}
      onSelect={onSelect}
      draggable={!isArchivedGroup}
    />
  ))

  return (
    <Collapsible open={isOpen} onOpenChange={onToggle}>
      <div className={cn(
        "rounded-lg border bg-card overflow-hidden",
        isArchivedGroup && "border-dashed opacity-80"
      )}>

        <CollapsibleTrigger asChild>
          <button className="w-full flex items-center gap-2 px-3 py-2 hover:bg-muted/40 transition-colors">
            <ChevronDown className={cn(
              "w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 shrink-0",
              !isOpen && "-rotate-90"
            )} />
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <span className="text-sm font-medium">{label}</span>
              {isArchivedGroup && (
                <span className="text-[11px] text-muted-foreground">({groupAccounts.length})</span>
              )}
            </div>
            {!isArchivedGroup && (
              <span className={cn(
                "text-sm font-semibold font-mono shrink-0",
                total < 0 ? "text-destructive" : "text-foreground"
              )}>
                {formatCurrency(total)}
              </span>
            )}
          </button>
        </CollapsibleTrigger>

        <CollapsibleContent>
          <Separator className="opacity-50" />
          {isArchivedGroup ? (
            <div>{rows}</div>
          ) : (
            <DndContext
              id={`account-group-${label}`}
              sensors={sensors}
              collisionDetection={closestCenter}
              modifiers={[restrictToVerticalAxis, restrictToParentElement]}
              onDragEnd={handleDragEnd}
            >
              <SortableContext items={ids} strategy={verticalListSortingStrategy}>
                <div>{rows}</div>
              </SortableContext>
            </DndContext>
          )}
        </CollapsibleContent>

      </div>
    </Collapsible>
  )
}

export function AccountGroupedList({
  accounts,
  onSelect,
  onReorder,
}: AccountGroupedListProps) {
  const { list, handleReorder } = useAccountReorder({
    accounts,
    onReorder: onReorder ?? (() => {}),
  })

  const groups = React.useMemo(() => buildGroups(list), [list])

  // Archived starts collapsed by default; active groups start open
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set([ARCHIVED_GROUP]))

  function toggleGroup(label: string) {
    setCollapsed(prev => {
      const next = new Set(prev)
      next.has(label) ? next.delete(label) : next.add(label)
      return next
    })
  }

  // Keep Archived pinned last regardless of where it falls in map insertion order
  const orderedEntries = [...groups.entries()].sort(([a], [b]) => {
    if (a === ARCHIVED_GROUP) return 1
    if (b === ARCHIVED_GROUP) return -1
    return 0
  })

  return (
    <TooltipProvider delayDuration={600}>
      <div className="flex flex-col gap-2">
        {orderedEntries.map(([label, { total, accounts: groupAccounts }]) => (
          <AccountGroupSection
            key={label}
            label={label}
            total={total}
            isOpen={!collapsed.has(label)}
            onToggle={() => toggleGroup(label)}
            groupAccounts={groupAccounts}
            onReorder={handleReorder}
            onSelect={onSelect}
          />
        ))}
      </div>
    </TooltipProvider>
  )
}