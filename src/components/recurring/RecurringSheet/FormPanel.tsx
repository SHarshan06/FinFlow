"use client"

import * as React from "react"
import { toast } from "sonner"
import { getTags } from "@/src/actions/tags"
import {
  createRecurringTransaction,
  updateRecurringTransaction,
  pauseRecurringTransaction,
  resumeRecurringTransaction,
  deleteRecurringTransaction,
} from "@/src/actions/recurring"
import { RecurringFormFields, type RecurringFormErrors } from "./FormFields"
import { INITIAL_RECURRING_FORM_DATA } from "@/src/types/recurring"
import type { RecurringFormData, SerializedRecurring } from "@/src/types/recurring"
import type { SerializedAccount } from "@/src/types/accounts"
import type { Category } from "@/src/types/categories"
import type { Tag } from "@/generated/prisma/client"

interface RecurringFormPanelProps {
  mode:         "add" | "edit"
  recurring?:   SerializedRecurring
  accounts:     SerializedAccount[]
  categories:   Category[]
  submitRef:    React.MutableRefObject<(() => void) | null>
  deleteRef?:   React.MutableRefObject<(() => void) | null>
  onSuccess:    (r: SerializedRecurring, mode: "add" | "edit") => void
  onDeleted?:   (id: string) => void
  onLoadingChange?: (v: boolean) => void
}

function serializeDate(val: any): string {
  if (!val) return ""
  if (val instanceof Date) return val.toISOString().split("T")[0]
  return String(val).split("T")[0]
}

function validate(data: RecurringFormData): RecurringFormErrors {
  const e: RecurringFormErrors = {}
  if (!data.type)      e.type      = "Select a type"
  if (!data.name.trim()) e.name    = "Name is required"
  const n = parseFloat(data.amount)
  if (!data.amount)      e.amount  = "Amount is required"
  else if (isNaN(n) || n <= 0) e.amount = "Enter a valid amount"
  if (!data.accountId)   e.accountId  = "Select an account"
  if (!data.categoryId)  e.categoryId = "Select a category"
  if (!data.frequency)   e.frequency  = "Select a frequency"
  if (!data.startDate)   e.startDate  = "Select a start date"
  if (data.frequency === "CUSTOM" && !data.customDays)
    e.customDays = "Enter number of days"
  if (data.maxOccurrences && parseInt(data.maxOccurrences) < 1)
    e.maxOccurrences = "Must be at least 1"
  return e
}

function recurringToFormData(recurring: SerializedRecurring): RecurringFormData {
  return {
    type:           recurring.type as "INCOME" | "EXPENSE",
    name:           recurring.name,
    amount:         String(recurring.amount),
    accountId:      recurring.account?.id ?? "",
    categoryId:     recurring.category?.id ?? "",
    frequency:      recurring.frequency,
    customDays:     recurring.customDays ? String(recurring.customDays) : "",
    startDate:      serializeDate(recurring.startDate),
    endDate:        serializeDate(recurring.endDate),
    maxOccurrences: recurring.maxOccurrences ? String(recurring.maxOccurrences) : "",
    note:           recurring.note ?? "",
  }
}

export function RecurringFormPanel({
  mode, recurring, accounts, categories,
  submitRef, deleteRef, onSuccess, onDeleted, onLoadingChange,
}: RecurringFormPanelProps) {
  const [data, setData] = React.useState<RecurringFormData>(() =>
    mode === "edit" && recurring
      ? recurringToFormData(recurring)
      : { ...INITIAL_RECURRING_FORM_DATA, type: "EXPENSE" }
  )

  // local copy of recurring so isActive/etc reflect pause/resume immediately
  const [current, setCurrent] = React.useState<SerializedRecurring | undefined>(recurring)

  const [tagIds,    setTagIds]    = React.useState<string[]>([])
  const [tags,      setTags]      = React.useState<Tag[]>([])
  const [submitted, setSubmitted] = React.useState(false)
  const [errors,    setErrors]    = React.useState<RecurringFormErrors>({})
  const [actionLoading, setActionLoading] = React.useState(false)

  React.useEffect(() => {
    if (mode === "edit" && recurring) {
      setData(recurringToFormData(recurring))
      setCurrent(recurring)
    } else if (mode === "add") {
      setData({ ...INITIAL_RECURRING_FORM_DATA, type: "EXPENSE" })
      setCurrent(undefined)
      setTagIds([])
      setSubmitted(false)
      setErrors({})
    }
  }, [mode, recurring?.id])

  React.useEffect(() => {
    getTags().then(setTags).catch(() => setTags([]))
  }, [])

  function set(key: keyof RecurringFormData, value: any) {
    setData(prev => ({ ...prev, [key]: value }))
  }

  async function handleSubmit() {
    setSubmitted(true)
    const errs = validate(data)
    setErrors(errs)
    if (Object.keys(errs).length > 0) return

    onLoadingChange?.(true)
    try {
      if (mode === "add") {
        const result = await createRecurringTransaction(data)
        onSuccess(result, "add")
      } else if (current) {
        const result = await updateRecurringTransaction(current.id, data)
        setCurrent(result)
        onSuccess(result, "edit")
      }
    } catch (err: any) {
      toast.error(err?.message ?? "Something went wrong")
    } finally {
      onLoadingChange?.(false)
    }
  }

  React.useEffect(() => {
    submitRef.current = handleSubmit
  })

  React.useEffect(() => {
    if (deleteRef) deleteRef.current = handleDelete
  })

  async function handleToggle() {
    if (!current) return
    setActionLoading(true)
    onLoadingChange?.(true)
    try {
      const updated = current.isActive
        ? await pauseRecurringTransaction(current.id)
        : await resumeRecurringTransaction(current.id)
      setCurrent(updated)
      onSuccess(updated, "edit")
      toast.success(current.isActive ? "Paused" : "Resumed")
    } catch {
      toast.error("Failed to update")
    } finally {
      setActionLoading(false)
      onLoadingChange?.(false)
    }
  }

  async function handleDelete() {
    if (!current) return
    setActionLoading(true)
    onLoadingChange?.(true)
    try {
      await deleteRecurringTransaction(current.id)
      onDeleted?.(current.id)
      toast.success("Recurring deleted")
    } catch {
      toast.error("Failed to delete")
    } finally {
      setActionLoading(false)
      onLoadingChange?.(false)
    }
  }

  return (
    <div className="flex flex-col">
      <RecurringFormFields
        data={data}
        errors={submitted ? errors : {}}
        submitted={submitted}
        accounts={accounts}
        categories={categories}
        tags={tags}
        tagIds={tagIds}
        mode={mode}
        meta={mode === "edit" && current ? {
          isActive:        current.isActive,
          lastRunAt:       current.lastRunAt,
          nextDueAt:       current.nextDueAt,
          occurrenceCount: (current as any).occurrenceCount,
        } : undefined}
        onSet={set}
        onTagsChange={setTagIds}
        onToggle={mode === "edit" && current ? handleToggle : undefined}
        toggleLoading={actionLoading}
      />
    </div>
  )
}