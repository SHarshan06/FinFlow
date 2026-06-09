// use-transaction-manage.ts
"use client"

import * as React from "react"
import { updateTransaction } from "@/src/actions/transactions"
import type { SerializedTransaction } from "@/src/types/transactions"
import type { AddedPayload } from "@/src/hooks/use-transaction-form"

type Selected = SerializedTransaction | "add" | null

interface UseTransactionManageOptions {
  open:             boolean
  defaultSelected?: "add" | SerializedTransaction | null
  onUpdate:         (tx: SerializedTransaction) => void
  onAdd:            (payload: AddedPayload) => void
  onOpenChange:     (open: boolean) => void
}

export function useTransactionManage({
  open, defaultSelected,
  onUpdate, onAdd, onOpenChange,
}: UseTransactionManageOptions) {
  const [selected,   setSelected]   = React.useState<Selected>(null)
  const [editMode,   setEditMode]   = React.useState(false)
  const [loading,    setLoading]    = React.useState(false)
  const [error,      setError]      = React.useState<string | null>(null)
  const [addLoading, setAddLoading] = React.useState(false)
  const [addValid,   setAddValid]   = React.useState(false)

  const addSubmitRef = React.useRef<(() => void) | null>(null)

  const isAdd  = !editMode && (selected === "add" || (selected === null && defaultSelected === "add"))
  const isEdit = editMode && selected !== null && selected !== "add"

  React.useEffect(() => {
    if (open) {
      setSelected(defaultSelected ?? null)
      setEditMode(defaultSelected !== "add" && defaultSelected !== null)
      setError(null)
    }
  }, [open, defaultSelected])

  function handleChange(key: keyof SerializedTransaction, value: any) {
    setSelected(prev => (prev && prev !== "add") ? { ...prev, [key]: value } : prev)
  }

  async function handleSave() {
    if (!isEdit) return
    const tx = selected as SerializedTransaction
    setLoading(true)
    setError(null)
    try {
      const updated = await updateTransaction(tx.id, {
        type:           tx.type,
        name:           tx.name           ?? undefined,
        amount:         String(tx.amount),
        walletId:       tx.walletId,
        toWalletId:     tx.transferToId   ?? undefined,
        categoryId:     tx.categoryId     ?? undefined,
        note:           tx.note           ?? undefined,
        date:           tx.date instanceof Date
                          ? tx.date.toISOString()
                          : String(tx.date),
        transferFee:    tx.transferFee    ? String(tx.transferFee)    : undefined,
        amountReceived: tx.amountReceived ? String(tx.amountReceived) : undefined,
      })
      onUpdate(updated)  // ← removed incorrect cast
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
    isAdd, isEdit,
    handleChange, handleSave,
    handleAdded, handleClose,
  }
}