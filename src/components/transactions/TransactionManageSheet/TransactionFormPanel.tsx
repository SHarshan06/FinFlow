"use client"

import * as React from "react"
import { format } from "date-fns"
import { CalendarIcon, AlertCircle, BanknoteIcon } from "lucide-react"

import { useTransactionForm } from "@/src/hooks/use-transaction-form"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import { Label } from "@/src/components/ui/label"
import { Textarea } from "@/src/components/ui/textarea"
import { Calendar } from "@/src/components/ui/calendar"
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/src/components/ui/popover"
import { cn } from "@/src/lib/utils"

import type {
  SerializedTransaction, TransactionFormData, TransactionType,
} from "@/src/types/transactions"
import type { SerializedWallet } from "@/src/types/wallets"
import { TRANSACTION_TYPE_LABELS } from "@/src/constants/transactions"
import { Category } from "@/src/types/categories"
import { TransactionWalletPicker } from "./TransactionWalletPicker"
import { FieldError } from "./TransactionFormRenderers"
import { CategoryPicker } from "./TransactionCategoryPicker"
import { RecurringSection } from "./TransactionRecurringSection"
import type { RecurringUIData } from "@/src/types/recurring"
import { RECURRING_UI_DEFAULT } from "@/src/types/recurring"
import { txToFormData } from "@/src/utils/transactions"
import { MerchantPicker } from "./TransactionMerchantPicker"
import { Tabs, TabsList, TabsTrigger } from "../../ui/tabs"
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from "../../ui/input-group"
import { deleteRecurringTransaction } from "@/src/actions/recurring"

// ─── Types ────────────────────────────────────────────────────────────────────

type Mode = "add" | "edit"

interface TransactionFormPanelProps {
  mode: Mode
  transaction?: SerializedTransaction
  wallets: SerializedWallet[]
  categories: Category[]
  recentMerchants?: string[]
  onChange?: (key: keyof SerializedTransaction, value: any) => void
  onAdd?: (payload: AddedPayload) => void
  submitRef?: React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?: (valid: boolean) => void
  initialRecurring?: (RecurringUIData & { id: string }) | null
  beforeSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>
}

// In add mode all 3 types are available.
// In edit mode for income/expense: only INCOME and EXPENSE shown (no TRANSFER).
// In edit mode for transfer: only TRANSFER shown (locked).
const TX_TYPES_ALL:             TransactionType[] = ["INCOME", "EXPENSE", "TRANSFER"]
const TX_TYPES_INCOME_EXPENSE:  TransactionType[] = ["INCOME", "EXPENSE"]
const TX_TYPES_TRANSFER_ONLY:   TransactionType[] = ["TRANSFER"]

const NOTE_MAX = 280

// ─── Helpers ──────────────────────────────────────────────────────────────────

function walletCurrency(wallets: SerializedWallet[], walletId: string): string {
  return wallets.find(w => w.id === walletId)?.currency ?? ""
}

function availableTypes(mode: Mode, currentType: TransactionType | ""): TransactionType[] {
  if (mode === "add") return TX_TYPES_ALL
  if (currentType === "TRANSFER") return TX_TYPES_TRANSFER_ONLY
  return TX_TYPES_INCOME_EXPENSE
}

// ─── Component ────────────────────────────────────────────────────────────────

export function TransactionFormPanel({
  mode,
  transaction,
  wallets,
  categories,
  recentMerchants = [],
  onChange,
  onAdd,
  submitRef,
  onLoadingChange,
  onValidChange,
  initialRecurring,
  beforeSaveRef,
}: TransactionFormPanelProps) {
  const [recurring, setRecurring] = React.useState<RecurringUIData>(() =>
    initialRecurring
      ? {
          enabled:        initialRecurring.enabled,
          frequency:      initialRecurring.frequency,
          customDays:     initialRecurring.customDays,
          endDate:        initialRecurring.endDate,
          maxOccurrences: initialRecurring.maxOccurrences,
        }
      : RECURRING_UI_DEFAULT
  )

  // touched tracks which fields the user has interacted with.
  // For edit mode we pre-seed every field as touched so validation runs immediately.
  const [touched, setTouched] = React.useState<Partial<Record<keyof TransactionFormData, boolean>>>(() => ({
    type:       true,
    amount:     true,
    walletId:   true,
    categoryId: true,
    date:       true,
    toWalletId: true,
  }))

  // Re-seed recurring when initialRecurring changes (sheet re-opens)
  React.useEffect(() => {
    if (initialRecurring) {
      setRecurring({
        enabled:        initialRecurring.enabled,
        frequency:      initialRecurring.frequency,
        customDays:     initialRecurring.customDays,
        endDate:        initialRecurring.endDate,
        maxOccurrences: initialRecurring.maxOccurrences,
      })
    } else {
      setRecurring(RECURRING_UI_DEFAULT)
    }
  }, [initialRecurring?.id])

  const { formData, setFormData, handleChange } = useTransactionForm({
    mode,
    transaction,
    onChange,
    onAdd,
    submitRef,
    onLoadingChange,
    onValidChange,
    recurring,
  })

  const data        = mode === "edit" ? txToFormData(transaction!) : formData
  const activeWallets = wallets.filter(w => !w.isArchived)
  const isTransfer  = data.type === "TRANSFER"

  const fromCurrency = walletCurrency(activeWallets, data.walletId)
  const toCurrency   = walletCurrency(activeWallets, data.toWalletId ?? "")
  const isCrossCurrency = isTransfer && !!toCurrency && toCurrency !== fromCurrency

  const showRecurringInEdit = mode === "edit" && !!initialRecurring

  // Disable recurring when transfer type is active
  React.useEffect(() => {
    if (isTransfer && recurring.enabled) {
      setRecurring(prev => ({ ...prev, enabled: false }))
    }
  }, [isTransfer])

  // Register beforeSave hook for recurring deletion
  React.useEffect(() => {
    if (!beforeSaveRef) return
    if (mode === "edit" && initialRecurring?.id && !recurring.enabled) {
      beforeSaveRef.current = () => deleteRecurringTransaction(initialRecurring.id)
    } else {
      beforeSaveRef.current = null
    }
  }, [mode, initialRecurring?.id, recurring.enabled])

  // ── Field helpers ──────────────────────────────────────────────────────────

  function touch(key: keyof TransactionFormData) {
    setTouched(prev => ({ ...prev, [key]: true }))
  }

  function set(key: keyof TransactionFormData, value: any) {
    touch(key)
    if (mode === "edit") {
      onChange?.(key as keyof SerializedTransaction, value)
    } else {
      setFormData(prev => ({ ...prev, [key]: value }))
    }
  }

  function handleTypeChange(newType: TransactionType) {
    if (mode === "edit") {
      onChange?.("type" as keyof SerializedTransaction, newType)
      onChange?.("categoryId" as keyof SerializedTransaction, "")
    } else {
      setFormData(prev => ({ ...prev, type: newType, categoryId: "" }))
    }
    setTouched(prev => ({ ...prev, type: true, categoryId: true }))
  }

  // ── Validation ─────────────────────────────────────────────────────────────

  const errors: Partial<Record<keyof TransactionFormData, string>> = {}

  if (touched.type && !data.type)
    errors.type = "Please select a type"

  if (touched.amount) {
    const n = parseFloat(data.amount)
    if (!data.amount)        errors.amount = "Amount is required"
    else if (isNaN(n))       errors.amount = "Enter a valid number"
    else if (n <= 0)         errors.amount = "Amount must be greater than zero"
  }

  if (touched.date && !data.date)
    errors.date = "Date is required"

  if (touched.walletId && !data.walletId)
    errors.walletId = "Select a wallet"

  // Category is required for income/expense (not for transfers).
  // Also fires when the user has changed type (touched.type) and categoryId is empty.
  if (!isTransfer && (touched.categoryId || (touched.type && !data.categoryId))) {
    if (!data.categoryId) errors.categoryId = "Category is required"
  }

  if (isTransfer && touched.toWalletId && !data.toWalletId)
    errors.toWalletId = "Select destination wallet"

  if (isTransfer && data.walletId && data.toWalletId && data.walletId === data.toWalletId)
    errors.toWalletId = "Source and destination wallets must be different"

  // Cross-currency: amount received is required and must be > 0
  if (isCrossCurrency && touched.amountReceived) {
    const n = parseFloat(data.amountReceived ?? "")
    if (!data.amountReceived)  errors.amountReceived = "Amount received is required"
    else if (isNaN(n) || n <= 0) errors.amountReceived = "Enter a valid amount"
  }

  const recurringErrors: Partial<Record<keyof RecurringUIData, string>> = {}
  if (recurring.enabled && recurring.frequency === "CUSTOM" && !recurring.customDays)
    recurringErrors.customDays = "Enter number of days"

  const selectedDate = data.date ? new Date(data.date + "T00:00:00") : undefined
  const typeTabs     = availableTypes(mode, data.type)
  const fromWallet = activeWallets.find(w => w.id === data.walletId)
  const enteredAmount = parseFloat(data.amount) || 0
  const transferTotal = enteredAmount + (parseFloat(data.transferFee ?? "") || 0)
  const isOverdraft = (() => {
    if (!fromWallet || errors.amount || !data.walletId) return false
    if (data.type === "EXPENSE")  return enteredAmount > fromWallet.balance
    if (data.type === "TRANSFER") return transferTotal  > fromWallet.balance
    return false
  })()

  return (
    <div className="flex flex-col gap-4">

      {/* ── Type ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs font-medium">Type of Transaction</Label>
        <Tabs
          value={data.type}
          onValueChange={v => handleTypeChange(v as TransactionType)}
          className="w-full"
        >
          <TabsList className="w-full group-data-horizontal/tabs:h-9">
            {typeTabs.map(type => (
              <TabsTrigger key={type} value={type} className="flex-1 h-8">
                {TRANSACTION_TYPE_LABELS[type]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <FieldError msg={errors.type} />
      </div>

      {/* ── Wallet(s) ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label className="text-xs font-medium">
            {isTransfer ? "From wallet" : "Wallet"}
          </Label>
          <FieldError msg={errors.walletId} />
        </div>
        <div onBlur={() => touch("walletId")}>
          <TransactionWalletPicker
            wallets={activeWallets}
            value={data.walletId}
            onChange={v => set("walletId", v)}
            placeholder="Select wallet"
            error={errors.walletId}
          />
        </div>
      </div>

      {isTransfer && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">To wallet</Label>
            <FieldError msg={errors.toWalletId} />
          </div>
          <div onBlur={() => touch("toWalletId")}>
            <TransactionWalletPicker
              wallets={activeWallets}
              value={data.toWalletId ?? ""}
              onChange={v => set("toWalletId", v)}
              exclude={data.walletId}
              placeholder="Select destination wallet"
              error={errors.toWalletId}
            />
          </div>
        </div>
      )}

      {/* ── Amount + Date / Amount received / Fee ─────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-amount" className="text-xs font-medium">
            {isTransfer ? "Amount sent" : "Amount"}
          </Label>
          <FieldError msg={errors.amount} />
        </div>
        <InputGroup
          className={cn(errors.amount && "border-destructive focus-within:ring-destructive")}
        >
          <InputGroupAddon>
            <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
          </InputGroupAddon>
          <InputGroupInput
            id="tx-amount"
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={data.amount}
            onChange={e => set("amount", e.target.value)}
            onBlur={() => touch("amount")}
          />
          {fromCurrency && (
            <InputGroupAddon align="inline-end">
              <InputGroupText className="text-xs font-medium text-muted-foreground">
                {fromCurrency}
              </InputGroupText>
            </InputGroupAddon>
          )}
        </InputGroup>
      </div>

      {/* Date — non-transfer */}
      {!isTransfer && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Date</Label>
            <FieldError msg={errors.date} />
          </div>
          <Popover>
            <InputGroup>
              <InputGroupAddon>
                <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="input-group-control"
                  aria-invalid={!!errors.date}
                  onBlur={() => touch("date")}
                  className={cn(
                    "flex h-9 w-full items-center px-3 text-left text-sm outline-none",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Pick a date"}
                </button>
              </PopoverTrigger>
            </InputGroup>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={d => set("date", d ? format(d, "yyyy-MM-dd") : "")}
                defaultMonth={selectedDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* Cross-currency: amount received */}
      {isCrossCurrency && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="tx-amount-received" className="text-xs font-medium">
              Amount received
            </Label>
            <FieldError msg={(errors).amountReceived} />
          </div>
          <InputGroup
            className={cn(
              (errors).amountReceived &&
                "border-destructive focus-within:ring-destructive"
            )}
          >
            <InputGroupAddon>
              <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              id="tx-amount-received"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={data.amountReceived ?? ""}
              onChange={e => set("amountReceived", e.target.value)}
              onBlur={() =>
                setTouched(prev => ({ ...prev, amountReceived: true }))
              }
            />
            <InputGroupAddon align="inline-end">
              <InputGroupText className="text-xs font-medium text-muted-foreground">
                {toCurrency}
              </InputGroupText>
            </InputGroupAddon>
          </InputGroup>
        </div>
      )}

      {/* Same-currency transfer: optional fee */}
      {isTransfer && !isCrossCurrency && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="tx-fee" className="text-xs font-medium">
            Transfer fee{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <InputGroup>
            <InputGroupAddon>
              <BanknoteIcon className="h-3.5 w-3.5 text-muted-foreground" />
            </InputGroupAddon>
            <InputGroupInput
              id="tx-fee"
              type="number"
              min="0"
              step="0.01"
              placeholder="0.00"
              value={data.transferFee ?? ""}
              onChange={e => set("transferFee", e.target.value)}
            />
            {fromCurrency && (
              <InputGroupAddon align="inline-end">
                <InputGroupText className="text-xs font-medium text-muted-foreground">
                  {fromCurrency}
                </InputGroupText>
              </InputGroupAddon>
            )}
          </InputGroup>
        </div>
      )}

      {/* ── Date (transfer only — full width below amount row) ────────────── */}
      {isTransfer && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Date</Label>
            <FieldError msg={errors.date} />
          </div>
          <Popover>
            <InputGroup>
              <InputGroupAddon>
                <CalendarIcon className="h-3.5 w-3.5 text-muted-foreground" />
              </InputGroupAddon>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  data-slot="input-group-control"
                  aria-invalid={!!errors.date}
                  onBlur={() => touch("date")}
                  className={cn(
                    "flex h-9 w-full items-center px-3 text-left text-sm outline-none",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  {selectedDate ? format(selectedDate, "MMM d, yyyy") : "Pick a date"}
                </button>
              </PopoverTrigger>
            </InputGroup>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={d => set("date", d ? format(d, "yyyy-MM-dd") : "")}
                defaultMonth={selectedDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {/* ── Category (non-transfer only) ──────────────────────────────────── */}
      {!isTransfer && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-medium">Category</Label><FieldError msg={errors.categoryId} />
            {categories.filter(c => !c.parentId).length === 0 && (
              <span className="text-[10px] text-muted-foreground">
                No categories yet — add one in Settings
              </span>
            )}
          </div>
          <div onBlur={() => touch("categoryId")}>
            <CategoryPicker
              categories={categories}
              value={data.categoryId}
              onChange={v => set("categoryId", v)}
              filterType={data.type as TransactionType | ""}
              error={errors.categoryId}
            />
          </div>
        </div>
      )}

      {/* ── Merchant / Payee (non-transfer only) ──────────────────────────── */}
      {!isTransfer && (
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs font-medium">
            Merchant / Payee{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <MerchantPicker
            value={data.name ?? ""}
            onChange={v => set("name", v)}
            suggestions={recentMerchants}
          />
        </div>
      )}

      {/* ── Note ──────────────────────────────────────────────────────────── */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="tx-note" className="text-xs font-medium">
            Note{" "}
            <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <span
            className={cn(
              "text-[10px] tabular-nums",
              (data.note?.length ?? 0) > NOTE_MAX * 0.9
                ? "text-destructive"
                : "text-muted-foreground"
            )}
          >
            {data.note?.length ?? 0}/{NOTE_MAX}
          </span>
        </div>
        <Textarea
          id="tx-note"
          placeholder="Add a note…"
          value={data.note}
          onChange={e => {
            if (e.target.value.length <= NOTE_MAX) set("note", e.target.value)
          }}
          rows={3}
          className="resize-none"
        />
      </div>

      {/* ── Recurring ─────────────────────────────────────────────────────── */}
      {!isTransfer && (mode === "add" || showRecurringInEdit) && (
        <RecurringSection
          data={recurring}
          set={patch => setRecurring(prev => ({ ...prev, ...patch }))}
          errors={recurringErrors}
        />
      )}

      {isOverdraft && fromWallet && (
        <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-3 py-2">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Exceeds wallet balance of{" "}
            <span className="font-medium">
              {fromCurrency} {fromWallet.balance.toFixed(2)}
            </span>
            {data.type === "TRANSFER" && (parseFloat(data.transferFee ?? "") || 0) > 0
              ? " (including transfer fee)"
              : ""}
          </p>
        </div>
      )}
    </div>
  )
}