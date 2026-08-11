import * as React from "react"
import { updateAccount } from "@/src/actions/accounts"
import type { SerializedAccount } from "@/src/types/accounts"

type Selected = SerializedAccount | "add" | null

interface UseAccountManageOptions {
  open:             boolean
  defaultSelected?: "add" | SerializedAccount | null
  onUpdate:         (account: SerializedAccount) => void
  onAdd:            (account: SerializedAccount) => void
  onOpenChange:     (open: boolean) => void
}

export function useAccountManage({
  open, defaultSelected,
  onUpdate, onAdd, onOpenChange,
}: UseAccountManageOptions) {
  const [selected,   setSelected]   = React.useState<Selected>(null)
  const [loading,    setLoading]    = React.useState(false)
  const [error,      setError]      = React.useState<string | null>(null)
  const [addLoading, setAddLoading] = React.useState(false)
  const [addValid,   setAddValid]   = React.useState(false)

  const addSubmitRef = React.useRef<(() => void) | null>(null)

  const isAdd  = selected === "add"
  const isEdit = selected !== null && selected !== "add"

  React.useEffect(() => { if (open) setSelected(defaultSelected ?? null) }, [open])

  function handleChange(key: keyof SerializedAccount, value: any) {
    setSelected(prev => (prev && prev !== "add") ? { ...prev, [key]: value } : prev)
  }

  async function handleSave() {
    if (!isEdit) return
    const account = selected as SerializedAccount
    setLoading(true)
    setError(null)
    try {
      const updated = await updateAccount(account.id, {
        isArchived:     account.isArchived,
        name:           account.name,
        type:           account.type,
        color:          account.color          ?? undefined,
        balance:        String(account.balance),
        cardNetwork:    account.cardNetwork    ?? undefined,
        lastFourDigits: account.lastFourDigits ?? undefined,
        expiryMonth:    account.expiryMonth    ? String(account.expiryMonth)    : undefined,
        expiryYear:     account.expiryYear     ? String(account.expiryYear)     : undefined,
        cardholderName: account.cardholderName ?? undefined,
        creditLimit:    account.creditLimit    ? String(account.creditLimit)    : undefined,
        statementDay:   account.statementDay   ? String(account.statementDay)   : undefined,
        paymentDueDay:  account.paymentDueDay  ? String(account.paymentDueDay)  : undefined,
        bankName:       account.bankName       ?? undefined,
        accountType:    account.accountType    ?? undefined,
        accountNumber:  account.accountNumber  ?? undefined,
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

  function handleAdded(account: SerializedAccount) {
    onAdd(account)
    setSelected(null)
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