// use-transaction-form.ts
"use client"

import * as React from "react"
import { createTransaction } from "@/src/actions/transactions"
import { createRecurringTransaction } from "@/src/actions/recurring"
import type { SerializedTransaction, TransactionFormData } from "@/src/types/transactions"
import type { SerializedRecurring, RecurringUIData } from "@/src/types/recurring"

const INITIAL_FORM_DATA: TransactionFormData = {
  type:           "",
  name:           "",
  amount:         "",
  walletId:       "",
  categoryId:     "",
  date:           new Date().toISOString().split("T")[0],
  note:           "",
  toWalletId:     "",
  transferFee:    "",
  amountReceived: "",
}

type Mode = "add" | "edit"

export type AddedPayload =
  | { kind: "transaction"; data: SerializedTransaction }
  | { kind: "recurring";   data: SerializedRecurring }

interface UseTransactionFormOptions {
  mode:             Mode
  transaction?:     SerializedTransaction
  recurring?:       RecurringUIData
  onChange?:        (key: keyof SerializedTransaction, value: any) => void
  onAdd?:           (payload: AddedPayload) => void
  submitRef?:       React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?:   (valid: boolean) => void
}

export function useTransactionForm({
  mode, onChange, onAdd, recurring,
  submitRef, onLoadingChange, onValidChange,
}: UseTransactionFormOptions) {
  const [formData, setFormData] = React.useState<TransactionFormData>(INITIAL_FORM_DATA)
  const [loading,  setLoading]  = React.useState(false)
  const [error,    setError]    = React.useState<string | null>(null)

  const onValidChangeRef   = React.useRef(onValidChange)
  const onLoadingChangeRef = React.useRef(onLoadingChange)
  React.useLayoutEffect(() => { onValidChangeRef.current   = onValidChange   }, [onValidChange])
  React.useLayoutEffect(() => { onLoadingChangeRef.current = onLoadingChange }, [onLoadingChange])

  const isRecurringAdd = recurring?.enabled && formData.type !== "TRANSFER"

  const isValid = React.useMemo(() => {
    if (mode !== "add") return true

    const isTransfer = formData.type === "TRANSFER"

    const baseValid =
      !!formData.type     &&
      !!formData.walletId &&
      !!formData.amount   &&
      !isNaN(parseFloat(formData.amount)) &&
      parseFloat(formData.amount) > 0 &&
      !!formData.date &&
      (isTransfer ? !!formData.toWalletId : true)

    if (!baseValid) return false

    if (isRecurringAdd) {
      if (!recurring.frequency) return false
      if (recurring.frequency === "CUSTOM" && !recurring.customDays) return false
    }

    return true
  }, [
    formData.type, formData.walletId, formData.toWalletId,
    formData.amount, formData.date, mode,
    isRecurringAdd, recurring?.frequency, recurring?.customDays,
  ])

  React.useEffect(() => { onValidChangeRef.current?.(isValid)   }, [isValid])
  React.useEffect(() => { onLoadingChangeRef.current?.(loading) }, [loading])

  // Stable ref so submitRef always calls the latest handleSubmit
  // without needing to be in the dep array
  const handleSubmitRef = React.useRef<() => void>(() => {})
  React.useEffect(() => {
    if (submitRef) submitRef.current = () => handleSubmitRef.current()
  }, [submitRef])

  function handleChange(key: keyof TransactionFormData, value: any) {
    if (mode === "edit") {
      onChange?.(key as keyof SerializedTransaction, value)
    } else {
      setFormData(prev => ({ ...prev, [key]: value }))
    }
  }

  async function handleSubmit() {
    setLoading(true)
    setError(null)
    try {
      if (isRecurringAdd) {
        const saved = await createRecurringTransaction({
          type:           formData.type as "INCOME" | "EXPENSE",
          name:           formData.name,
          amount:         formData.amount,
          walletId:       formData.walletId,
          categoryId:     formData.categoryId,
          frequency:      recurring!.frequency,
          customDays:     recurring!.customDays,
          startDate:      formData.date,
          endDate:        recurring!.endDate,
          maxOccurrences: recurring!.maxOccurrences,
          note:           formData.note,
        })
        onAdd?.({ kind: "recurring", data: saved })
      } else {
        const saved = await createTransaction(formData)
        onAdd?.({ kind: "transaction", data: saved })  // ← removed incorrect cast
      }
      setFormData(INITIAL_FORM_DATA)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  handleSubmitRef.current = handleSubmit

  return {
    formData, setFormData,
    loading, error,
    handleChange, handleSubmit,
  }
}