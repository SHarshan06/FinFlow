"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { getRules } from "@/src/actions/rules"
import type { SerializedRule } from "@/src/actions/rules"
import type { TransactionFormData } from "@/src/types/transactions"

export type RulePreviewResult = {
  ruleName:   string
  categoryId?: string
  tagIds?:     string[]
  status?:     string
  goalId?:     string
  note?:       string
  name?:       string
}

type FormSnapshot = {
  name:       string
  amount:     string
  categoryId: string
  accountId:  string
}

function evaluateCondition(
  condition: SerializedRule["conditions"][0],
  snapshot: FormSnapshot,
): boolean {
  let fieldValue: string | number = ""
  switch (condition.field) {
    case "MERCHANT_NAME": fieldValue = snapshot.name;                    break
    case "AMOUNT":        fieldValue = parseFloat(snapshot.amount) || 0; break
    case "CATEGORY_ID":   fieldValue = snapshot.categoryId;              break
    case "ACCOUNT_ID":    fieldValue = snapshot.accountId;               break
  }
  switch (condition.operator) {
    case "CONTAINS":     return String(fieldValue).toLowerCase().includes(condition.value.toLowerCase())
    case "EQUALS":       return String(fieldValue).toLowerCase() === condition.value.toLowerCase()
    case "GREATER_THAN": return Number(fieldValue) > Number(condition.value)
    case "LESS_THAN":    return Number(fieldValue) < Number(condition.value)
    default:             return false
  }
}

function evaluateRule(rule: SerializedRule, snapshot: FormSnapshot): boolean {
  const active = rule.conditions.filter(c => c.isActive)
  if (!active.length) return false
  const groups = new Map<string, typeof active>()
  for (const c of active) {
    if (!groups.has(c.groupId)) groups.set(c.groupId, [])
    groups.get(c.groupId)!.push(c)
  }
  for (const group of groups.values()) {
    if (!group.some(c => evaluateCondition(c, snapshot))) return false
  }
  return true
}

function applyRules(rules: SerializedRule[], snapshot: FormSnapshot): RulePreviewResult | null {
  const merged: RulePreviewResult & { tagIds: string[] } = { ruleName: "", tagIds: [] }
  let matched = false

  for (const rule of rules) {
    if (!rule.isActive) continue
    if (!evaluateRule(rule, snapshot)) continue
    matched = true
    if (!merged.ruleName) merged.ruleName = rule.name
    for (const action of rule.actions.filter(a => a.isActive)) {
      switch (action.type) {
        case "SET_CATEGORY":      merged.categoryId = action.value; break
        case "ADD_TAG":           merged.tagIds.push(action.value); break
        case "SET_STATUS":        merged.status     = action.value; break
        case "LINK_GOAL":         merged.goalId     = action.value; break
        case "SET_NOTE":          merged.note       = action.value; break
        case "SET_MERCHANT_NAME": merged.name       = action.value; break
        case "HIDE":              merged.status     = "HIDDEN";     break
      }
    }
    if (rule.stopOnMatch) break
  }

  if (!matched) return null
  return { ...merged, tagIds: [...new Set(merged.tagIds)] }
}

export type RuleClearResult = Partial<{
  categoryId: true
  tagIds:     string[]   // specific IDs to remove
  status:     true
  goalId:     true
  note:       true
  name:       true
}>

export function useRulePreview(
  data: TransactionFormData,
  onApply: (result: RulePreviewResult) => void,
  onClear: (fields: RuleClearResult) => void,
) {
  const rulesRef       = useRef<SerializedRule[]>([])
  const lastResultRef  = useRef<RulePreviewResult | null>(null)
  const debounceRef    = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [appliedRule, setAppliedRule] = useState<string | null>(null)

  useEffect(() => {
    getRules().then(r => { rulesRef.current = r })
  }, [])

  const evaluate = useCallback((snapshot: FormSnapshot) => {
    if (!rulesRef.current.length) return
    const result = applyRules(rulesRef.current, snapshot)
    const prev   = lastResultRef.current

    if (result) {
      // New rule matched — clear fields set by previous rule first
      if (prev && prev.ruleName !== result.ruleName) {
        const toClear: RuleClearResult = {}
        if (prev.categoryId) toClear.categoryId = true
        if (prev.tagIds?.length) toClear.tagIds = prev.tagIds
        if (prev.status)     toClear.status     = true
        if (prev.goalId)     toClear.goalId     = true
        if (prev.note)       toClear.note       = true
        if (prev.name)       toClear.name       = true
        onClear(toClear)
      }
      lastResultRef.current = result
      onApply(result)
      setAppliedRule(result.ruleName)
    } else {
      // No rule matched — clear whatever the last rule set
      if (prev) {
        const toClear: RuleClearResult = {}
        if (prev.categoryId) toClear.categoryId = true
        if (prev.tagIds?.length) toClear.tagIds = prev.tagIds
        if (prev.status)     toClear.status     = true
        if (prev.goalId)     toClear.goalId     = true
        if (prev.note)       toClear.note       = true
        if (prev.name)       toClear.name       = true
        onClear(toClear)
        lastResultRef.current = null
      }
      setAppliedRule(null)
    }
  }, [onApply, onClear])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      evaluate({
        name:       data.name       ?? "",
        amount:     data.amount     ?? "",
        categoryId: data.categoryId ?? "",
        accountId:  data.accountId  ?? "",
      })
    }, 350)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [data.name, data.amount, data.accountId, evaluate])

  return { appliedRule }
}