// src/hooks/use-account-form.ts
import * as React from "react"
import { INITIAL_ACCOUNT_FORM_DATA, ACCOUNT_TYPES } from "@/src/constants/accounts"
import type { SerializedAccount, AccountFormData, AccountType } from "@/src/types/accounts"
import { createAccount } from "@/src/actions/accounts"

type Mode = "add" | "edit"

interface UseAccountFormOptions {
  mode:             Mode
  account?:         SerializedAccount
  onChange?:        (key: keyof SerializedAccount, value: any) => void
  onAdd?:           (account: SerializedAccount) => void
  submitRef?:       React.MutableRefObject<(() => void) | null>
  onLoadingChange?: (loading: boolean) => void
  onValidChange?:   (valid: boolean) => void
}

export function useAccountForm({
  mode, account, onChange, onAdd,
  submitRef, onLoadingChange, onValidChange,
}: UseAccountFormOptions) {
  const [addStep,  setAddStep]  = React.useState<"type" | "details">("type")
  const [formData, setFormData] = React.useState<AccountFormData>(INITIAL_ACCOUNT_FORM_DATA)
  const [loading,  setLoading]  = React.useState(false)
  const [error,    setError]    = React.useState<string | null>(null)

  const onValidChangeRef   = React.useRef(onValidChange)
  const onLoadingChangeRef = React.useRef(onLoadingChange)
  React.useLayoutEffect(() => { onValidChangeRef.current   = onValidChange   }, [onValidChange])
  React.useLayoutEffect(() => { onLoadingChangeRef.current = onLoadingChange }, [onLoadingChange])

  const isValid = React.useMemo(() => {
    if (mode !== "add") return true
    if (!formData.name.trim() || !formData.type) return false
    return true
  }, [formData.name, formData.type, mode])

  React.useEffect(() => { onValidChangeRef.current?.(isValid)   }, [isValid])
  React.useEffect(() => { onLoadingChangeRef.current?.(loading) }, [loading])

  const handleSubmitRef = React.useRef<() => void>(() => {})
  React.useEffect(() => {
    if (submitRef) submitRef.current = () => handleSubmitRef.current()
  }, [submitRef])

  function handleChange(key: keyof AccountFormData, value: any) {
    if (mode === "edit") {
      onChange?.(key as keyof SerializedAccount, value)
    } else {
      setFormData(prev => ({ ...prev, [key]: value }))
    }
  }

  function handleTypeSelect(type: AccountType) {
    const color = ACCOUNT_TYPES.find(a => a.type === type)?.color ?? ""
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
      const saved = await createAccount(formData)
      onAdd?.(saved)
      setFormData(INITIAL_ACCOUNT_FORM_DATA)
      setAddStep("type")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong")
    } finally {
      setLoading(false)
    }
  }

  handleSubmitRef.current = handleSubmit

  return {
    addStep, setAddStep,
    formData, setFormData,
    loading, error,
    handleChange, handleTypeSelect, handleSubmit,
  }
}