import * as LucideIcons from "lucide-react"
import type { ElementType } from "react"
import { WalletIcon } from "lucide-react"
import { Badge } from "@/src/components/ui/badge"
import { cn } from "@/src/lib/utils"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { DisplayRow } from "@/src/utils/transactions"

// ─── Icon lookup ──────────────────────────────────────────────────────────────
// Use `as any` cast — Lucide icons are objects, not plain functions,
// so `typeof icon === "function"` returns false and breaks lookup.

function getLucideIcon(name?: string | null): ElementType | null {
  if (!name) return null
  const Icon = (LucideIcons as any)[name]
  return Icon ?? null
}

// ─── CategoryDot ─────────────────────────────────────────────────────────────
// Coloured circle with icon — matches the CategoryIcon used in the picker.

function CategoryDot({
  icon, color,
}: {
  icon?: string | null
  color?: string | null
}) {
  const Icon = getLucideIcon(icon)
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-md text-white shrink-0 size-7",
      )}
      style={{ background: color ?? "var(--muted)"}}
    >
      {Icon && <Icon className="size-3.5"/>}
    </span>
  )
}

// ─── WalletCell ───────────────────────────────────────────────────────────────

interface WalletCellProps {
  wallet: SerializedTransaction["wallet"] | undefined | null
}

export function WalletCell({ wallet }: WalletCellProps) {
  if (!wallet) return <span className="text-muted-foreground text-xs">—</span>
  return (
    <div className="flex items-center gap-1.5">
      <WalletIcon className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
      <span className="text-sm">{wallet.name}</span>
    </div>
  )
}

// ─── CategoryBadge ────────────────────────────────────────────────────────────
// Always shows the TOP-LEVEL (parent) category name + icon.

interface CategoryBadgeProps {
  category: SerializedTransaction["category"]
}

export function CategoryBadge({ category }: CategoryBadgeProps) {
  if (!category) return <span className="text-muted-foreground text-xs">—</span>

  const cat     = category as any
  const display = cat.parent ?? cat   // show parent if subcategory, else self
  const Icon    = getLucideIcon(display.icon)

  return (
    <Badge
      variant="outline"
      className="gap-1.5 text-xs font-normal px-2 py-0.5 border-border/60 bg-muted/40"
    >
      {Icon && <Icon />}
      {display.name}
    </Badge>
  )
}

interface TransactionCellProps {
  row: DisplayRow
}

export function TransactionCell({ row }: TransactionCellProps) {
  const cat = row.category as any
  const parent = cat?.parent ?? null
  const isSub = !!parent

  const isTransfer = (row as any).type === "TRANSFER"

  // Category names
  const categoryName = isSub ? parent?.name : cat?.name
  const subcategoryName = isSub ? cat?.name : null

  // Treat empty string / spaces as no name
  const transactionName =
    typeof row.name === "string" && row.name.trim().length > 0
      ? row.name.trim()
      : null

  const fallbackLabel = isTransfer ? "Transfer" : "Uncategorized"

  const primaryLabel =
    transactionName ??
    categoryName ??
    fallbackLabel

  const secondaryLabel =
    subcategoryName ??
    categoryName ??
    null

  const dotIcon = cat?.icon ?? parent?.icon ?? (isTransfer ? "ArrowLeftRight" : null)
  const dotColor = cat?.color ?? parent?.color ?? (isTransfer ? "#6b7280" : null)

  return (
    <div className="flex items-center gap-2.5 min-w-0">
      <CategoryDot icon={dotIcon} color={dotColor} />

      <div className="flex flex-col min-w-0">
        <span className="text-sm font-medium truncate leading-tight">
          {primaryLabel}
        </span>

        {secondaryLabel && (
          <span className="text-xs text-muted-foreground truncate leading-tight mt-0.5">
            {secondaryLabel}
          </span>
        )}
      </div>
    </div>
  )
}