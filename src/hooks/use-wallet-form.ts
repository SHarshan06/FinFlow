// use-wallet-form.ts
import * as React from "react"
import { INITIAL_FORM_DATA, WALLET_TYPES } from "@/src/constants/wallets"
import type { SerializedWallet, WalletFormData, WalletType } from "@/src/types/wallets"
import { createWallet } from "@/src/actions/wallets"

type Mode = "add" | "edit"

interface UseWalletFormOptions {
  mode:             Mode
  wallet?:          SerializedWallet
  onChange?:        (key: keyof SerializedWallet, value: any) => void
  onAdd?:           (wallet: SerializedWallet) => void
  submitRef?:       React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?:   (valid: boolean) => void
}

export function useWalletForm({
  mode, wallet, onChange, onAdd,
  submitRef, onLoadingChange, onValidChange,
}: UseWalletFormOptions) {
  const [addStep,  setAddStep]  = React.useState<"type" | "details">("type")
  const [formData, setFormData] = React.useState<WalletFormData>(INITIAL_FORM_DATA)
  const [loading,  setLoading]  = React.useState(false)
  const [error,    setError]    = React.useState<string | null>(null)

  const onValidChangeRef   = React.useRef(onValidChange)
  const onLoadingChangeRef = React.useRef(onLoadingChange)
  React.useLayoutEffect(() => { onValidChangeRef.current   = onValidChange   }, [onValidChange])
  React.useLayoutEffect(() => { onLoadingChangeRef.current = onLoadingChange }, [onLoadingChange])

  const isValid = React.useMemo(() => {
    if (mode !== "add") return true
    return !!formData.name.trim() && !!formData.currency && !!formData.type
  }, [formData.name, formData.currency, formData.type, mode])

  React.useEffect(() => { onValidChangeRef.current?.(isValid)   }, [isValid])
  React.useEffect(() => { onLoadingChangeRef.current?.(loading) }, [loading])

  // Same stable-ref pattern as use-transaction-form —
  // avoids handleSubmit closing over stale formData
  const handleSubmitRef = React.useRef<() => void>(() => {})
  React.useEffect(() => {
    if (submitRef) submitRef.current = () => handleSubmitRef.current()
  }, [submitRef])

  function handleChange(key: keyof WalletFormData, value: any) {
    if (mode === "edit") {
      onChange?.(key as keyof SerializedWallet, value)
    } else {
      setFormData(prev => ({ ...prev, [key]: value }))
    }
  }

  function handleTypeSelect(type: WalletType) {
    const color = WALLET_TYPES.find(w => w.type === type)?.color ?? ""
    if (mode === "edit") {
      onChange?.("type", type)
      onChange?.("color", color)
    } else {
      setFormData(prev => ({ ...prev, type, color }))
      setAddStep("details")
    }
  }

  async function handleSubmit() {
    setLoading(true)
    setError(null)
    try {
      const saved = await createWallet(formData)
      onAdd?.(saved)
      setFormData(INITIAL_FORM_DATA)
      setAddStep("type")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  // Always point to latest handleSubmit so submitRef never captures stale formData
  handleSubmitRef.current = handleSubmit

  return {
    addStep, setAddStep,
    formData, setFormData,
    loading, error,
    handleChange, handleTypeSelect, handleSubmit,
  }
}