import * as React from "react"
import { updateWallet, reorderWallets } from "@/src/actions/wallets"
import type { SerializedWallet } from "@/src/types/wallets"

type Selected = SerializedWallet | "add" | null

interface UseWalletManageOptions {
  wallets: SerializedWallet[]
  open: boolean
  defaultSelected?: "add" | SerializedWallet | null
  onReorder: (wallets: SerializedWallet[]) => void
  onUpdate: (wallet: SerializedWallet) => void
  onAdd: (wallet: SerializedWallet) => void
  onOpenChange: (open: boolean) => void
}

export function useWalletManage({
  wallets, open, defaultSelected,
  onReorder, onUpdate, onAdd, onOpenChange,
}: UseWalletManageOptions) {
  const [list,       setList]       = React.useState<SerializedWallet[]>(wallets)
  const [selected,   setSelected]   = React.useState<Selected>(null)
  const [loading,    setLoading]    = React.useState(false)
  const [error,      setError]      = React.useState<string | null>(null)
  const [addLoading, setAddLoading] = React.useState(false)
  const [addValid,   setAddValid]   = React.useState(false)

  const dragIndex    = React.useRef<number | null>(null)
  const addSubmitRef = React.useRef<(() => void) | null>(null)

  const isAdd  = selected === "add"
  const isEdit = selected !== null && selected !== "add"

  React.useEffect(() => { setList(wallets) }, [wallets])
  React.useEffect(() => { if (open) setSelected(defaultSelected ?? null) }, [open])

  function handleDragStart(i: number) { dragIndex.current = i }

  function handleDragOver(e: React.DragEvent, i: number) {
    e.preventDefault()
    if (dragIndex.current === null || dragIndex.current === i) return
    const next = [...list]
    const [moved] = next.splice(dragIndex.current, 1)
    next.splice(i, 0, moved)
    dragIndex.current = i
    setList(next)
  }

  async function handleDragEnd() {
    dragIndex.current = null
    onReorder(list)
    await reorderWallets(list.map(w => w.id))
  }

  function handleChange(key: keyof SerializedWallet, value: any) {
    setSelected(prev => (prev && prev !== "add") ? { ...prev, [key]: value } : prev)
  }

  async function handleSave() {
    if (!isEdit) return
    const wallet = selected as SerializedWallet
    setLoading(true)
    setError(null)
    try {
      const updated = await updateWallet(wallet.id, {
        isArchived:     wallet.isArchived,
        name:           wallet.name,
        type:           wallet.type,
        color:          wallet.color      ?? undefined,
        currency:       wallet.currency,
        balance:        String(wallet.balance),
        // Card fields — now directly on wallet
        cardNetwork:    wallet.cardNetwork    ?? undefined,
        lastFourDigits: wallet.lastFourDigits ?? undefined,
        expiryMonth:    wallet.expiryMonth    ? String(wallet.expiryMonth)  : undefined,
        expiryYear:     wallet.expiryYear     ? String(wallet.expiryYear)   : undefined,
        cardholderName: wallet.cardholderName ?? undefined,
        creditLimit:    wallet.creditLimit    ? String(wallet.creditLimit)  : undefined,
        statementDay:   wallet.statementDay   ? String(wallet.statementDay) : undefined,
        paymentDueDay:  wallet.paymentDueDay  ? String(wallet.paymentDueDay): undefined,
        // Bank fields — now directly on wallet
        bankName:       wallet.bankName       ?? undefined,
        accountType:    wallet.accountType    ?? undefined,
        accountNumber:  wallet.accountNumber  ?? undefined,
      })
      onUpdate(updated)
      setList(prev => prev.map(w => w.id === updated.id ? updated : w))
      setSelected(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  function handleAdded(wallet: SerializedWallet) {
    setList(prev => [...prev, wallet])
    onAdd(wallet)
    setSelected(wallet)
  }

  function handleClose() {
    if (loading) return
    setSelected(null)
    onOpenChange(false)
  }

  return {
    list, selected, setSelected,
    loading, error,
    addLoading, setAddLoading,
    addValid, setAddValid,
    addSubmitRef,
    isAdd, isEdit,
    handleDragStart, handleDragOver, handleDragEnd,
    handleChange, handleSave,
    handleAdded, handleClose,
  }
}