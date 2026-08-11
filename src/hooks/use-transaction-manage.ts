// src/hooks/use-transaction-manage.ts
"use client"

import * as React from "react"
import { updateTransaction } from "@/src/actions/transactions"
import { updateRecurringTransaction } from "@/src/actions/recurring"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"
import type { RecurringUIData } from "@/src/types/recurring"

type Selected = SerializedTransaction | "add" | null

interface UseTransactionManageOptions {
  open:              boolean
  defaultSelected?:  "add" | SerializedTransaction | null
  onUpdate:          (tx: SerializedTransaction) => void
  onAdd:             (payload: AddedPayload) => void
  onOpenChange:      (open: boolean) => void
  initialRecurring?: (RecurringUIData & { id: string }) | null
}

export function useTransactionManage({
  open, defaultSelected,
  onUpdate, onAdd, onOpenChange,
  initialRecurring,
}: UseTransactionManageOptions) {
  const [selected,   setSelected]   = React.useState<Selected>(null)
  const [editMode,   setEditMode]   = React.useState(false)
  const [loading,    setLoading]    = React.useState(false)
  const [error,      setError]      = React.useState<string | null>(null)
  const [addLoading, setAddLoading] = React.useState(false)
  const [addValid,   setAddValid]   = React.useState(false)
  const [submitted,  setSubmitted]  = React.useState(false)

  const addSubmitRef = React.useRef<(() => void) | null>(null)

  const isAdd  = !editMode && (selected === "add" || (selected === null && defaultSelected === "add"))
  const isEdit = editMode && selected !== null && selected !== "add"

  React.useEffect(() => {
    if (open) {
      setSelected(defaultSelected ?? null)
      setEditMode(defaultSelected !== "add" && defaultSelected !== null)
      setError(null)
      setSubmitted(false)
    }
  }, [open, defaultSelected])

  function validateEdit(tx: SerializedTransaction): boolean {
    if (!tx.amount || isNaN(parseFloat(String(tx.amount))) || parseFloat(String(tx.amount)) <= 0) return false
    if (!tx.accountId) return false
    if (!tx.date) return false
    if (tx.type === "TRANSFER" && !tx.transferToId) return false
    return true
  }

  function handleChange(key: keyof SerializedTransaction, value: any) {
    setSelected(prev => (prev && prev !== "add") ? { ...prev, [key]: value } : prev)
  }

  async function handleSave(
    beforeSaveRef?: React.MutableRefObject<(() => Promise<void>) | null>,
    recurringState?: RecurringUIData,
  ) {
    if (!isEdit) return
    const tx = selected as SerializedTransaction
    setSubmitted(true)
    if (!validateEdit(tx)) return
    setLoading(true)
    setError(null)
    try {
      // Run any pre-save hook (e.g. delete recurring if toggle was turned off)
      if (beforeSaveRef?.current) await beforeSaveRef.current()

      // If this sheet was opened for a recurring record and recurring is still
      // enabled, update the recurring entry in addition to (or instead of) the tx
      if (initialRecurring?.id && recurringState?.enabled) {
        await updateRecurringTransaction(initialRecurring.id, {
          type:           tx.type as "INCOME" | "EXPENSE",
          name:           tx.name        ?? undefined,
          amount:         String(tx.amount),
          accountId:      tx.accountId,
          categoryId:     tx.categoryId  ?? undefined,
          note:           tx.note        ?? undefined,
          frequency:      recurringState.frequency,
          customDays:     recurringState.customDays,
          endDate:        recurringState.endDate,
          maxOccurrences: recurringState.maxOccurrences,
        })
        // Close without updating the tx list — the parent refetches recurrings
        setSelected(null)
        onOpenChange(false)
        return
      }

      // Normal transaction update
      const updated = await updateTransaction(tx.id, {
        type:        tx.type,
        name:        tx.name        ?? undefined,
        amount:      String(tx.amount),
        accountId:   tx.accountId,
        toAccountId: tx.transferToId ?? undefined,
        categoryId:  tx.categoryId  ?? undefined,
        note:        tx.note        ?? undefined,
        status:      tx.status,
        date:        tx.date instanceof Date
                       ? tx.date.toISOString()
                       : String(tx.date),
        transferFee: tx.transferFee ? String(tx.transferFee) : undefined,
        tagIds:      tx.tags?.map(t => t.id)  ?? [],
        splits:      tx.splits?.map(sp => ({
          categoryId: sp.categoryId ?? undefined,
          amount:     String(sp.amount),
          note:       sp.note ?? undefined,
        })) ?? [],
      })
      onUpdate(updated)
      setSelected(null)
      onOpenChange(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  function handleAdded(payload: AddedPayload) {
    onAdd(payload)
    onOpenChange(false)
  }

  function handleClose() {
    if (loading) return
    setSelected(null)
    onOpenChange(false)
  }

  return {
    selected, setSelected,
    loading, error,
    addLoading, setAddLoading,
    addValid, setAddValid,
    addSubmitRef,
    isAdd, isEdit, submitted,
    handleChange, handleSave,
    handleAdded, handleClose,
  }
}