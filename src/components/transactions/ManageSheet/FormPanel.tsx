"use client"

import * as React from "react"
import { useTransactionForm } from "@/src/hooks/use-transaction-form"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import type { SerializedTransaction, TransactionFormData, TransactionType } from "@/src/types/transactions"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { RecurringUIData } from "@/src/types/recurring"
import { RECURRING_UI_DEFAULT } from "@/src/types/recurring"
import { txToFormData } from "@/src/utils/transactions"
import { deleteRecurringTransaction } from "@/src/actions/recurring"
import { getTags } from "@/src/actions/tags"
import { TransactionFormFields } from "./FormFields"
import { TransactionViewFields } from "./ViewFields"
import type { SplitRow } from "./FormFields"
import type { Tag } from "@/generated/prisma/client"

type Mode = "add" | "edit"

const TX_TYPES_ALL:            TransactionType[] = ["INCOME", "EXPENSE", "TRANSFER"]
const TX_TYPES_INCOME_EXPENSE: TransactionType[] = ["INCOME", "EXPENSE"]
const TX_TYPES_TRANSFER_ONLY:  TransactionType[] = ["TRANSFER"]

function availableTypes(mode: Mode, currentType: TransactionType | ""): TransactionType[] {
  if (mode === "add") return TX_TYPES_ALL
  if (currentType === "TRANSFER") return TX_TYPES_TRANSFER_ONLY
  return TX_TYPES_INCOME_EXPENSE
}

interface TransactionFormPanelProps {
  mode:              Mode
  transaction?:      SerializedTransaction
  accounts:          SerializedAccount[]
  categories:        Category[]
  tags?:             Tag[]
  recentMerchants?:  string[]
  onChange?:         (key: keyof SerializedTransaction, value: any) => void
  onAdd?:            (payload: AddedPayload) => void
  submitRef?:        React.MutableRefObject<(() => void) | null>
  onLoadingChange?:  (loading: boolean) => void
  onValidChange?:    (valid: boolean) => void
  initialRecurring?: (RecurringUIData & { id: string }) | null
  beforeSaveRef?:    React.MutableRefObject<(() => Promise<void>) | null>
  submitted?:        boolean
  /** Pre-select this account when opening in "add" mode, e.g. from an account's detail page */
  initialAccountId?: string
}

export function TransactionFormPanel({
  mode, transaction, accounts, categories, tags: tagsFromProps,
  recentMerchants = [], onChange, onAdd, submitRef, submitted: submittedProp,
  onLoadingChange, onValidChange, initialRecurring, beforeSaveRef,
  initialAccountId,
}: TransactionFormPanelProps) {

  // ── Fetch tags if not provided ──
  const [tags, setTags] = React.useState<Tag[]>(tagsFromProps ?? [])

  React.useEffect(() => {
    if (tagsFromProps && tagsFromProps.length > 0) {
      setTags(tagsFromProps)
      return
    }
    getTags().then(setTags).catch(err => {
      console.error("Failed to fetch tags:", err)
      setTags([])
    })
  }, [tagsFromProps])

  // ── Recurring state ──
  const [recurring, setRecurring] = React.useState<RecurringUIData>(() =>
    initialRecurring ? {
      enabled:        initialRecurring.enabled,
      frequency:      initialRecurring.frequency,
      customDays:     initialRecurring.customDays,
      endDate:        initialRecurring.endDate,
      maxOccurrences: initialRecurring.maxOccurrences,
    } : RECURRING_UI_DEFAULT
  )

  React.useEffect(() => {
    setRecurring(initialRecurring ? {
      enabled:        initialRecurring.enabled,
      frequency:      initialRecurring.frequency,
      customDays:     initialRecurring.customDays,
      endDate:        initialRecurring.endDate,
      maxOccurrences: initialRecurring.maxOccurrences,
    } : RECURRING_UI_DEFAULT)
  }, [initialRecurring?.id, transaction?.id])

  // ── Splits & tags state ──
  const [splitEnabled, setSplitEnabled] = React.useState(false)
  const [splits,       setSplits]       = React.useState<SplitRow[]>([])
  const [tagIds,       setTagIds]       = React.useState<string[]>([])

  React.useEffect(() => {
    if (mode === "edit" && transaction) {
      setSplitEnabled((transaction.splits?.length ?? 0) > 0)
      setSplits(transaction.splits?.map(sp => ({
        categoryId: sp.categoryId ?? "",
        amount:     String(sp.amount),
        note:       sp.note ?? "",
      })) ?? [])
      setTagIds(transaction.tags?.map(t => t.id) ?? [])
    } else {
      setSplitEnabled(false)
      setSplits([])
      setTagIds([])
    }
  }, [transaction?.id])

  const { formData, setFormData, submitted: hookSubmitted } = useTransactionForm({
    mode, onChange, onAdd, submitRef,
    onLoadingChange, onValidChange, recurring, onAfterAdd: () => setRecurring(RECURRING_UI_DEFAULT),
    initialAccountId,
  })

  const submitted = mode === "edit" ? (submittedProp ?? false) : hookSubmitted
  const data           = mode === "edit" ? txToFormData(transaction!) : formData
  const activeAccounts = accounts.filter(a => !a.isArchived)
  const isTransfer     = data.type === "TRANSFER"

  // Sync splits+tags into formData for add mode
  React.useEffect(() => {
    if (mode === "add") {
      setFormData(prev => ({ ...prev, splits: splitEnabled ? splits : [], tagIds }))
    }
  }, [splits, splitEnabled, tagIds, mode])

  // Disable recurring for transfers
  React.useEffect(() => {
    if (isTransfer && recurring.enabled)
      setRecurring(prev => ({ ...prev, enabled: false }))
  }, [isTransfer])

  // beforeSave hook for recurring deletion
  React.useEffect(() => {
    if (!beforeSaveRef) return
    beforeSaveRef.current = (mode === "edit" && initialRecurring?.id && !recurring.enabled)
      ? () => deleteRecurringTransaction(initialRecurring.id)
      : null
  }, [mode, initialRecurring?.id, recurring.enabled])

  // ── Handlers ──
  function set(key: keyof TransactionFormData, value: any) {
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
  }

  function handleSplitToggle(enabled: boolean) {
    setSplitEnabled(enabled)
    if (!enabled) setSplits([])
  }

  // ── Validation (errors always computed, only shown when submitted) ──
  const errors: Partial<Record<keyof TransactionFormData, string>> = {}

  if (!data.type)
    errors.type = "Please select a type"

  const n = parseFloat(data.amount)
  if (!data.amount)       errors.amount = "Amount is required"
  else if (isNaN(n))      errors.amount = "Enter a valid number"
  else if (n <= 0)        errors.amount = "Amount must be greater than zero"

  if (!data.date)
    errors.date = "Date is required"

  if (!data.accountId)
    errors.accountId = "Select an account"

  if (!isTransfer && !splitEnabled && !data.categoryId)
    errors.categoryId = "Category is required"

  if (isTransfer && !data.toAccountId)
    errors.toAccountId = "Select destination account"

  if (isTransfer && data.accountId && data.toAccountId && data.accountId === data.toAccountId)
    errors.toAccountId = "Source and destination accounts must be different"

  const recurringErrors: Partial<Record<keyof RecurringUIData, string>> = {}
  if (recurring.enabled && recurring.frequency === "CUSTOM" && !recurring.customDays)
    recurringErrors.customDays = "Enter number of days"

  const fromAccount = activeAccounts.find(
    a => a.id === (isTransfer ? (data as any).transferFromId ?? data.accountId : data.accountId)
  )
  const enteredAmount = parseFloat(data.amount) || 0
  const transferTotal = enteredAmount + (parseFloat(data.transferFee ?? "") || 0)
  const isOverdraft   = (() => {
    if (!fromAccount || errors.amount || !data.accountId) return false
    if (data.type === "EXPENSE")  return enteredAmount > fromAccount.balance
    if (data.type === "TRANSFER") return transferTotal  > fromAccount.balance
    return false
  })()

  const sharedProps = {
    data,
    errors,
    recurringErrors,
    activeAccounts,
    categories,
    recentMerchants,
    tags,
    recurring,
    splitEnabled,
    splits,
    tagIds,
    typeTabs: availableTypes(mode, data.type),
    isTransfer,
    isOverdraft,
    fromAccount,
    submitted,
    onTypeChange: handleTypeChange,
    onTouch: (_key: keyof TransactionFormData) => {}, // no-op: touched replaced by submitted
    onSet: set,
    onRecurringSet: (patch: Partial<RecurringUIData>) => setRecurring(prev => ({ ...prev, ...patch })),
    onSplitToggle: handleSplitToggle,
    onSplitsChange: setSplits,
    onTagsChange: setTagIds,
  }

  if (mode === "add") {
    return <TransactionFormFields {...sharedProps} mode="add" />
  }

  return (
    <TransactionViewFields
      {...sharedProps}
      showRecurringInEdit={!!initialRecurring}
      submitted={submitted ?? false}
    />
  )
}